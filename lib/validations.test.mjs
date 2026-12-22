import assert from "node:assert/strict";
import test from "node:test";
import {
  addRelativeInputSchema,
  biographySchema,
  createChartSchema,
  customRelativeSchema,
  factSchema,
  lifeEventSchema,
  personDetailsSchema,
  personPhotoSchema,
  maxPersonPhotoLength,
  idSchema,
  positionSchema,
  renameChartSchema,
} from "./validations.ts";

test("mutation IDs reject filter objects and invalid coordinates", () => {
  assert.equal(idSchema.safeParse({ not: "" }).success, false);
  assert.equal(idSchema.safeParse(undefined).success, false);
  assert.equal(idSchema.safeParse("").success, false);
  assert.equal(idSchema.safeParse("chart-id").success, true);
  const position = { chartId: "chart", personId: "person", x: 12, y: -42 };
  assert.equal(positionSchema.safeParse(position).success, true);
  assert.equal(
    positionSchema.safeParse({ ...position, x: Infinity }).success,
    false,
  );
  assert.equal(
    positionSchema.safeParse({ ...position, y: 1e12 }).success,
    false,
  );
  assert.equal(
    personDetailsSchema.safeParse({
      name: "Alex",
      isLiving: false,
      deathDate: "2999-01-01",
    }).success,
    false,
  );
  assert.equal(
    lifeEventSchema.safeParse({ title: "Event", description: "x".repeat(2001) })
      .success,
    false,
  );
});

test("profile photos accept removal and reject unsupported or oversized data", () => {
  const jpeg =
    "data:image/jpeg;base64," +
    Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString("base64");
  // Include a JPEG marker byte after the three-byte prefix so the encoded prefix is stable.
  assert.equal(personPhotoSchema.safeParse(jpeg).success, true);
  assert.equal(personPhotoSchema.safeParse(null).success, true);
  assert.equal(
    personPhotoSchema.safeParse("data:image/svg+xml;base64,PHN2Zz4=").success,
    false,
  );
  assert.equal(
    personPhotoSchema.safeParse("data:image/jpeg;base64,/9j/AAAA").success,
    false,
  );
  assert.equal(
    personPhotoSchema.safeParse(
      "data:image/jpeg;base64,/9j/" + "A".repeat(maxPersonPhotoLength),
    ).success,
    false,
  );
});

test("default relative requests accept omitted or empty custom form fields", () => {
  for (const kind of ["Mother", "Father", "Sibling", "Spouse", "Child"]) {
    const input = { chartId: "chart", anchorId: "person", kind, name: "Alex" };
    assert.equal(addRelativeInputSchema.safeParse(input).success, true);
    assert.equal(
      addRelativeInputSchema.safeParse({
        ...input,
        label: null,
        placement: null,
      }).success,
      true,
    );
    assert.equal(
      addRelativeInputSchema.safeParse({
        ...input,
        existingPersonId: "relative",
      }).success,
      true,
    );
  }
});

test("chart creation and rename validate names after trimming", () => {
  assert.deepEqual(
    createChartSchema.parse({ name: " Family ", rootName: " Alex " }),
    {
      name: "Family",
      rootName: "Alex",
    },
  );
  assert.equal(
    createChartSchema.safeParse({ name: "Family", rootName: " " }).success,
    false,
  );
  assert.equal(
    renameChartSchema.safeParse({ name: "x".repeat(101) }).success,
    false,
  );
});

test("custom relatives require a label and a supported placement", () => {
  const input = { name: " Alex ", label: " Uncle ", placement: "same" };
  assert.equal(customRelativeSchema.parse(input).label, "Uncle");
  assert.equal(
    customRelativeSchema.safeParse({ ...input, label: "x".repeat(51) }).success,
    false,
  );
  assert.equal(
    customRelativeSchema.safeParse({ ...input, placement: "left" }).success,
    false,
  );
});

test("person details validate full calendar dates and life status", () => {
  const input = {
    name: "Alex",
    isLiving: false,
    birthDate: "1950-01-01",
    deathDate: "2020-01-01",
  };
  assert.equal(personDetailsSchema.safeParse(input).success, true);
  assert.equal(
    personDetailsSchema.safeParse({ ...input, birthDate: "1950-02-30" })
      .success,
    false,
  );
  assert.equal(
    personDetailsSchema.safeParse({
      ...input,
      birthDate: "2999-01-01",
      deathDate: null,
    }).success,
    false,
  );
  assert.equal(
    personDetailsSchema.safeParse({ ...input, deathDate: "1949-12-31" })
      .success,
    false,
  );
  assert.equal(
    personDetailsSchema.safeParse({ ...input, isLiving: true }).success,
    false,
  );
  assert.equal(
    personDetailsSchema.safeParse({ ...input, isLiving: true, deathDate: null })
      .success,
    true,
  );
});

test("life event, fact, and biography fields enforce the documented bounds", () => {
  assert.equal(
    lifeEventSchema.safeParse({ title: "Moved", date: "1980" }).success,
    false,
  );
  assert.equal(
    lifeEventSchema.parse({ title: " Moved ", date: null }).title,
    "Moved",
  );
  assert.equal(factSchema.safeParse({ text: " " }).success, false);
  assert.equal(factSchema.safeParse({ text: "x".repeat(300) }).success, true);
  assert.equal(factSchema.safeParse({ text: "x".repeat(301) }).success, false);
  assert.equal(
    biographySchema.safeParse({ biography: "x".repeat(5000) }).success,
    true,
  );
  assert.equal(
    biographySchema.safeParse({ biography: "x".repeat(5001) }).success,
    false,
  );
});
