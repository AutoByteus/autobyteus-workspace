import { test } from "node:test";
import assert from "node:assert/strict";
import { parseUserActionRequest as parse } from "../dist/index.js";

const ask = (questions) => ({ action: "answer_questions", questions });
const review = (reference_files) => ({ action: "review", reference_files });
const act = { action: "other", action_name: "Sign in", computer_id: "c1" };
test("reads the three actions, including lists written as JSON", () => {
  const question = { text: "Which?", choices: ["A", "B"], multiple: true, optional: true };
  for (const request of [ask([question]), review(["/a.md"]), act]) assert.deepEqual(parse(request), request);
  assert.deepEqual(parse(ask(JSON.stringify([{ ...question, choices: '["A","B"]' }]))), ask([question]));
  assert.deepEqual(parse(review('["/a"]')), review(["/a"]));
  assert.deepEqual(parse({ ...act, questions: [], reference_files: "[]", computer_id: " " }),
    { action: "other", action_name: "Sign in" });
  assert.deepEqual(parse(ask([{ text: " When? ", choices: [] }])), ask([{ text: "When?" }]));
  assert.doesNotThrow(() => parse({ ...act, action_name: "😀".repeat(60) }));
});
test("rejects a bad argument and names its place", () => {
  for (const [value, field] of [
    [{}, "action"], [{ action: "choose" }, "action"], [{ ...act, extra: true }, "extra"],
    [{ ...act, questions: [{text: "?"}] }, "questions"], [{ ...act, action_name: " " }, "action_name"],
    [{ ...act, action_name: "a".repeat(61) }, "action_name"], [review([]), "reference_files"],
    [review(["relative"]), "reference_files[0]"], [ask([]), "questions"],
    [ask(Array(11).fill({ text: "?" })), "questions"], [ask("[]"), "questions"],
    [ask([{ text: " " }]), "questions[0].text"], [ask([{ text: "?", choices: ["a"] }]), "questions[0].choices"],
    [ask([{ text: "?", choices: ["a", " a "] }]), "questions[0].choices"],
    [ask([{ text: "?", multiple: false }]), "questions[0].multiple"],
    [ask([{ text: "?", optional: "false" }]), "questions[0].optional"],
    [ask([{ text: "?", upload: true }]), "upload"],
  ]) assert.throws(() => parse(value), error => error.message.includes(field), JSON.stringify(value));
});

test("normalizes links, description and recommended answers and reads its own output", () => {
  const links = ["http://localhost:3000", "https://example.com/a?q=a&b=x"];
  const description = "😀".repeat(300);
  for (const req of [{ action: "review", links }, { ...review(["/a"]), links, description }, { ...act, description },
    ask([{ text: "When?", choices: ["A", "B"], recommended: "B" }, { text: "Why?", recommended: "OK" }])]) {
    assert.deepEqual(parse(parse(req)), req);
  }
  assert.deepEqual(parse({ action: "review", links: JSON.stringify(links), description: " " }), { action: "review", links });
  assert.deepEqual(parse(ask([{text:"?", recommended:" B ", choices:["A"," B"]}, {text:"?",recommended:" "}])),
    ask([{text:"?", recommended:"B", choices:["A","B"]}, {text:"?"}]));
});

test("refuses the old name, misplaced fields, empty actions, invalid links and recommendations in plain words", () => {
  for (const [value,message] of [
    [{action:"review_files"}, "action must be one of: answer_questions, review, other."],
    [ask([]), "answer_questions needs questions."], [review([]), "review needs links, reference_files or both."],
    [{action:"other"}, "other needs action_name."],
    [{...ask([]), description:"What?"}, "description does not belong to answer_questions."],
    [{...act, links:["x"]}, "links does not belong to other."],
    [{...act, description:"😀".repeat(301)}, "description: Use at most 300 characters."],
    [ask([{text:"?",choices:["A","B"],recommended:"C"}]), "questions[0].recommended: Give one of the choices."],
    ...[null," ","ftp://example.com","javascript:alert(1)","http://", "https://bad host"].map(link =>
      [{action:"review",links:[link]}, "links[0]: Give an address that starts with http:// or https://."]),
  ]) assert.throws(() => parse(value), {message});
});
