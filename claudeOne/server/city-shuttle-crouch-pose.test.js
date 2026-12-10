const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Actors = require("../js/city-shuttle-actors");
const Geometry = require("../js/city-shuttle-geometry");
const People = require("../js/city-shuttle-people");

const profile = Actors.PROFILES[0];

function draw(crouch, travel, time = 0, handTargets) {
  const builder = new Geometry.Builder("crouch");
  builder.skinPoses = [];
  builder.skinEye = [0, 1, 0];
  const pose = {x:0, y:0, z:travel, yaw:0, crouch, footGround:() => 0, handTargets};
  const gait = Actors.stride("walk", profile, crouch);
  pose.gaitCycles = travel / gait;
  Actors.drawPerson(builder, "player", pose, profile, "walk", time, 1.26, 2, travel);
  const part = label => builder.objects.find(object => object.id.endsWith("/player" + label)).values;
  return {builder, part, skin:builder.skinPoses[0]};
}

test("the same crouched gait keeps the planted foot still and preserves carried hands", () => {
  const early = draw(1, .04);
  const later = draw(1, .21);
  assert.ok(Math.abs(early.part("shoe--1")[2] - later.part("shoe--1")[2]) < 1e-6);
  assert.ok(Math.abs(early.part("shoe--1")[1] - later.part("shoe--1")[1]) < 1e-6);
  assert.ok(later.part("shoe-1")[1] - early.part("shoe-1")[1] > .04);
  assert.deepEqual(draw(1, .04, 8).skin.joints, early.skin.joints);

  const hands = [[-.265, .91, .47], [.265, .91, .47]];
  const carried = draw(1, 0, 0, hands);
  assert.deepEqual(carried.part("hand--1").slice(0, 3), hands[0]);
  assert.deepEqual(carried.part("hand-1").slice(0, 3), hands[1]);
});

test("the crouched body and its rendered skin stay below the low beam", () => {
  const raw = fs.readFileSync(path.resolve(__dirname, "../libs/city-shuttle-people-20261110/people.data"));
  const pack = People.decode(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  const standing = draw(0, 0);
  const halfway = draw(.5, 0);
  const lowered = draw(1, 0);
  assert.equal(standing.skin.crouch, 0);
  assert.equal(halfway.skin.crouch, .5);
  assert.equal(lowered.skin.crouch, 1);
  assert.ok(standing.part("head")[1] > halfway.part("head")[1]);
  assert.ok(halfway.part("head")[1] > lowered.part("head")[1]);
  assert.ok(lowered.part("knee--1")[2] > standing.part("knee--1")[2] + .17);

  for (let sample = 0; sample < 12; sample++) {
    const {skin, part} = draw(1, sample * .76 / 12);
    const mesh = pack.models[skin.outfit];
    const matrices = People.poseMatrices(skin, mesh.rest, new Float32Array(256));
    const vertices = new DataView(mesh.geometry.buffer, mesh.geometry.byteOffset, mesh.geometry.byteLength);
    for (let at = 0; at < vertices.byteLength; at += 24) {
      const x = vertices.getInt16(at, true) * 2 / 32767;
      const y = vertices.getInt16(at + 2, true) * 2 / 32767;
      const z = vertices.getInt16(at + 4, true) * 2 / 32767;
      let height = 0;
      for (let i = 0; i < 4; i++) {
        const k = vertices.getUint8(at + 16 + i) * 16;
        height += (x * matrices[k + 1] + y * matrices[k + 5] + z * matrices[k + 9] + matrices[k + 13]) *
          vertices.getUint8(at + 20 + i) / 255;
      }
      assert.ok(height < 1.26, `skinned vertex reached ${height} m at crouch sample ${sample}`);
    }
    const hair = part("hair");
    assert.ok(hair[1] + hair[4] < 1.26);
  }
});
