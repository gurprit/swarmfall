import { Peer, type DataConnection, type PeerOptions } from "peerjs";
import { Raid, rate } from "./raid";
import { RaidView, pack } from "./raidFrame";
import { snapshot } from "./render";

const room = "gurprit-swarmfall-arcane-raid-v1";
const options: PeerOptions =
  location.hostname === "127.0.0.1" &&
  new URLSearchParams(location.search).has("localRaid")
    ? {
        host: "127.0.0.1",
        port: 4202,
        secure: false,
        config: { iceServers: [] },
      }
    : { secure: true };
const failure =
  "Couldn’t reach the shared field. Check your connection and try again.";
const full = "All eight wizards are fighting. Try again when a spot opens.";

// A single well-known signaling ID elects one host. A failed guest connection
// must never silently open a private world with a different ID.
export class Session {
  readonly view = new RaidView();
  private peer?: Peer;
  private host?: Raid;
  private guests = new Map<DataConnection, number>();
  private link?: DataConnection;
  private seat = 0;
  private timer?: number;
  private deadline = 0;
  private retry?: number;
  private x = 0;
  private y = 0;
  private joined = false;
  private stopped = false;
  constructor(
    private ready: (view: RaidView) => void,
    private message: (s: string, error: boolean) => void,
  ) {}
  start() {
    this.claim(true);
    this.timer = window.setInterval(() => this.pulse(), 1000 / rate);
  }
  steer(x: number, y: number) {
    const len = Math.max(1, Math.hypot(x, y));
    this.x = Math.round((100 * x) / len);
    this.y = Math.round((100 * y) / len);
  }
  private claim(asHost: boolean) {
    this.deadline = performance.now() + 15000;
    const peer = new Peer(
      asHost
        ? room
        : "wizard-" + crypto.getRandomValues(new Uint32Array(3)).join("-"),
      options,
    );
    this.peer = peer;
    peer.on("error", (e) => {
      if (this.peer !== peer) return;
      if (asHost && e.type === "unavailable-id" && !this.joined) {
        this.peer = undefined;
        peer.destroy();
        this.claim(false);
      } else if (!this.joined) this.fail(failure);
    });
    peer.on("disconnected", () => {
      if (this.peer !== peer) return;
      // Give up the battle if the room ID can no longer be held exclusively.
      if (asHost)
        this.fail(
          "Matchmaking disconnected. Rejoin to find the active battle.",
        );
    });
    peer.on("open", () => {
      if (this.peer !== peer) return;
      if (asHost) {
        this.host = new Raid();
        this.seat = 1;
        this.pulse();
      } else {
        const link = (this.link = peer.connect(room, {
          serialization: "raw",
          reliable: true,
        }));
        link.on("data", (data) => {
          if (link !== this.link) return;
          if (data === "full") return this.fail(full);
          if (typeof data === "string" && /^[2-8]$/.test(data)) {
            this.seat = Number(data);
            return;
          }
          if (!this.seat || !(data instanceof ArrayBuffer))
            return this.fail(failure);
          try {
            this.receive(data);
          } catch {
            this.fail("Invalid battle update. Please rejoin.");
          }
        });
        link.on("close", () => this.lost(link));
        link.on("error", () => this.lost(link));
      }
    });
    peer.on("connection", (link) => {
      if (this.peer !== peer || !this.host || link.serialization !== "raw")
        return link.close();
      link.on("open", () => {
        if (!this.host || this.guests.has(link)) return;
        const id = this.host.addPlayer();
        if (!id) {
          link.send("full");
          window.setTimeout(() => link.close(), 500);
          return;
        }
        this.guests.set(link, id);
        link.send(String(id));
      });
      link.on("data", (data) => {
        const id = this.guests.get(link);
        if (!id || !(data instanceof ArrayBuffer) || data.byteLength !== 2)
          return;
        const [x, y] = new Int8Array(data);
        this.host?.steer(id, x / 100, y / 100);
      });
      const leave = () => {
        const id = this.guests.get(link);
        if (id) this.host?.removePlayer(id);
        this.guests.delete(link);
      };
      link.on("close", leave);
      link.on("error", leave);
    });
  }
  private lost(link: DataConnection) {
    if (this.link !== link || this.stopped) return;
    if (!this.joined) return this.fail(failure);
    this.joined = false;
    this.seat = 0;
    this.link = undefined;
    const peer = this.peer;
    this.peer = undefined;
    peer?.destroy();
    this.steer(0, 0);
    this.message("Host left. Finding the next battle…", false);
    this.deadline = performance.now() + 16000;
    this.retry = window.setTimeout(
      () => this.claim(true),
      850 + Math.random() * 500,
    );
  }
  private receive(data: ArrayBuffer) {
    snapshot(this.view);
    this.view.applyFrame(data, this.seat);
    this.deadline = performance.now() + 7500;
    if (!this.joined) {
      this.joined = true;
      this.ready(this.view);
    }
  }
  private pulse() {
    if (this.stopped) return;
    if (this.host) {
      if (!this.host.rest && this.host.complete) {
        this.host = new Raid();
        for (const [link] of this.guests) {
          const id = this.host.addPlayer()!;
          this.guests.set(link, id);
          link.send(String(id));
        }
      }
      this.host.steer(1, this.x / 100, this.y / 100);
      this.host.advance();
      this.host.advance();
      const data = pack(this.host);
      this.receive(data);
      for (const link of this.guests.keys()) {
        if (link.open && link.dataChannel.bufferedAmount < 65536)
          link.send(data);
      }
    } else if (performance.now() > this.deadline) {
      if (this.link && this.joined) this.lost(this.link);
      else this.fail(failure);
    } else if (this.link?.open && this.link.dataChannel.bufferedAmount < 128) {
      this.link.send(new Int8Array([this.x, this.y]).buffer);
    }
  }
  private fail(reason: string) {
    this.stop();
    this.message(reason, true);
  }
  stop() {
    this.stopped = true;
    clearInterval(this.timer);
    clearTimeout(this.retry);
    const peer = this.peer;
    this.peer = undefined;
    this.link = undefined;
    this.host = undefined;
    this.guests.clear();
    peer?.destroy();
  }
}
