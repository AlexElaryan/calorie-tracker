import assert from "node:assert/strict";
import { test } from "node:test";
import type { Request, Response } from "express";
import { requireAdmin } from "../src/middleware/requireAdmin";

function createResponse() {
  const record = {
    statusCode: 200,
    body: undefined as unknown,
    headers: new Map<string, string>(),
  };
  const response = {
    status(code: number) {
      record.statusCode = code;
      return this;
    },
    json(body: unknown) {
      record.body = body;
      return this;
    },
    set(name: string, value: string) {
      record.headers.set(name, value);
      return this;
    },
  } as unknown as Response;

  return { response, record };
}

test("allows authenticated administrators", () => {
  const request = {
    user: {
      id: "22222222-2222-4222-8222-222222222222",
      name: "Admin",
      role: "admin",
      calorieLimit: 2100,
    },
  } as unknown as Request;
  const { response, record } = createResponse();
  let nextCalled = false;

  requireAdmin(request, response, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(record.statusCode, 200);
});

test("rejects regular users without calling next", () => {
  const request = {
    user: {
      id: "11111111-1111-4111-8111-111111111111",
      name: "User",
      role: "user",
      calorieLimit: 2100,
    },
  } as unknown as Request;
  const { response, record } = createResponse();
  let nextCalled = false;

  requireAdmin(request, response, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(record.statusCode, 403);
  assert.deepEqual(record.body, {
    error: "Forbidden",
    message: "Administrator access is required",
  });
});

test("rejects missing authentication with a Bearer challenge", () => {
  const request = { user: undefined } as unknown as Request;
  const { response, record } = createResponse();
  let nextCalled = false;

  requireAdmin(request, response, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(record.statusCode, 401);
  assert.equal(record.headers.get("WWW-Authenticate"), "Bearer");
  assert.deepEqual(record.body, {
    error: "Unauthorized",
    message: "Authentication is required",
  });
});
