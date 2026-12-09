import { test, expect } from "bun:test";
import { formatErrorMessage } from "../src/lib/error-translator";
test("senha vazada não vira senha curta", () => {
  expect(formatErrorMessage(new Error("Password is known to be weak and easy to guess, please choose a different one."))).toContain("vazamentos");
});
test("senha curta continua", () => {
  expect(formatErrorMessage(new Error("Password should be at least 8 characters."))).toContain("mínimo 8");
});
