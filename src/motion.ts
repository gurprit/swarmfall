import { meleeReach, weapons } from "./data";
import type { Point } from "./game";

export type AttackBeat = {
  pose: "slash" | "cast";
  phase: 0 | 1 | 2;
  t: number;
};

// An auto-attack may arrive without a wind-up. Damage and release always
// coincide with the combat event. A fast build compresses the recovery.
export function attackBeat(
  age: number,
  period: number,
  cooldown: number,
  blade: boolean,
  range: number,
): AttackBeat | undefined {
  const duration = Math.min(blade ? 0.27 : 0.23, period * 0.69);
  if (age < duration) {
    const t = age / duration;
    return { pose: blade ? "slash" : "cast", phase: t < 0.43 ? 1 : 2, t };
  }
  const windup = Math.min(0.1, period * 0.3);
  if (range <= weapons[6].r && cooldown > 0 && cooldown <= windup)
    return {
      pose: range <= meleeReach ? "slash" : "cast",
      phase: 0,
      t: -cooldown / windup,
    };
}

// Two separate coordinate spaces. The projectile lives on the simulation
// plane. Only its painted origin and height blend from the weapon to the body.
export type Launch = { dx: number; lift: number; distance: number };
export function flight(
  shot: Point,
  target: Point,
  launch: Launch,
  endLift: number,
  lob: boolean,
) {
  const left = Math.min(
    1,
    Math.hypot(shot.x - target.x, shot.y - target.y) /
      Math.max(1, launch.distance),
  );
  return {
    x: shot.x + left * launch.dx,
    y: shot.y,
    lift:
      endLift +
      (launch.lift - endLift) * left +
      (lob ? 152 * left * (1 - left) : 0),
  };
}
