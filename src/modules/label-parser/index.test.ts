import test from "node:test";
import assert from "node:assert/strict";
import { detectCbtLabel, extractTrackingNumber } from "./index";

const cbtSamples = [
  {
    name: "GOFO / ECO",
    text: "Reference4: CBTGofoCarteret CBT C04"
  },
  {
    name: "USPS APIs / USPS Ground Advantage",
    text: "USPS GROUND ADVANTAGE ... СВТ C02"
  },
  {
    name: "FedEx Ground + USPS e-VS",
    text: "FEDEX GROUND ... СВТ C11"
  },
  {
    name: "SwiftX",
    text: "Printed at ... aaBntr.C03 ... TTCВТ"
  },
  {
    name: "UniUni",
    text: "Keyl: CBTUniUniCarteret ... СВт C01"
  },
  {
    name: "PiggyShip / GRND",
    text: "Ref.1: CBTOnTracCarteret ... CBT C05"
  }
];

for (const sample of cbtSamples) {
  test(`detectCbtLabel identifies ${sample.name} sample as CBT`, () => {
    const result = detectCbtLabel(sample.text);

    assert.equal(result.isCbt, true);
    assert.ok(result.matchedPattern);
    assert.ok(result.matchedText);
  });
}

test("extractTrackingNumber parses spaced USPS OCR tracking", () => {
  const text = "USPS TRACKING # USPS Ship 9200 1904 1770 5101 2436 71";
  assert.equal(extractTrackingNumber(text), "9200190417705101243671");
});

test("extractTrackingNumber parses spaced FedEx OCR tracking", () => {
  const text = "FedEx Tracking ID# 3819 5292 7071";
  assert.equal(extractTrackingNumber(text), "381952927071");
});

test("extractTrackingNumber preserves truncated SwiftX OCR candidate", () => {
  const text = "SWX7630000000872315/1";
  assert.equal(extractTrackingNumber(text), "SWX7630000000872315");
});

test("extractTrackingNumber trims trailing PDF garbage from GOFO tracking", () => {
  const text = "TK GFUS01055612424193399 EWR.H BOS01 Reference4: CBTGofoCarteret";
  assert.equal(extractTrackingNumber(text), "GFUS01055612424193");
});

test("extractTrackingNumber keeps full USPS tracking when trailing SKU noise exists", () => {
  const text = "USPS TRACKING # USPS Ship 9200 1903 9410 9110 0627 719070-green*1;9070-black*1";
  assert.equal(extractTrackingNumber(text), "9200190394109110062771");
});

test("extractTrackingNumber trims trailing PDF garbage from LaserShip tracking", () => {
  const text = "Ref. 1: CBTOnTracCarteret 1LSD96I000YZ507 Ready By:";
  assert.equal(extractTrackingNumber(text), "1LSD96I000YZ507");
});
