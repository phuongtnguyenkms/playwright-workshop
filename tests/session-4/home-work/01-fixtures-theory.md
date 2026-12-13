# Assignment 1 — Fixtures (theory)

Answer in your own words, under each question. Short answers are fine (2–5 lines). Code snippets are welcome.
You may run the demo files in `tests/demo-session-4/` to check your thinking, but write the prediction **before** you run.

---

## Q1. What is a fixture?

Explain in one paragraph what a fixture is and name **three** built-in fixtures. Why does a test "ask" for a fixture by writing its name in the parameter list?

**Answer:** A fixture is a piece of setup (and teardown) that Playwright builds for a test and hands to it as an argument, so the test gets exactly the environment it needs and nothing else. Built-in examples: `page`, `context`, `request` (also `browser`, `browserName`). The test "asks" by naming the fixture in the destructured parameter: Playwright reads the parameter names, creates only those fixtures (plus their dependencies) lazily, and cleans them up after the test.

---

## Q2. Fixture vs `beforeEach` / `afterEach`

Give **three** concrete differences. Then say: in which situation would you still choose a hook?

**Answer:**
1. A fixture is **on demand**: only tests that list it pay for it; a `beforeEach` runs for every test in its scope.
2. Setup and teardown live **together** in one function (code before/after `use()`), and teardown runs even if the test fails; hooks split them in two places that can drift apart.
3. Fixtures are **reusable and composable**: they are typed, shared across files, can depend on each other and can have a worker scope; hooks are tied to one file/describe and share data via outer variables.

I would still use a hook for a small step that is specific to one file/describe and has no value to hand to the test, e.g. `page.goto('/')` for every test in that file.

---

## Q3. Predict the output

```ts
const test = base.extend<{ a: string; b: string }>({
  a: async ({}, use) => {
    console.log('a: setup');
    await use('A');
    console.log('a: teardown');
  },
  b: async ({ a }, use) => {
    console.log('b: setup');
    await use(a + 'B');
    console.log('b: teardown');
  },
});

test('one', async ({ b }) => { console.log('test one'); });
test('two', async ({ page }) => { console.log('test two'); });
```

Write the exact console output for **both** tests, in order.

**Answer:**
```
// test 'one' (asks for b, which needs a)
a: setup
b: setup
test one
b: teardown
a: teardown
// test 'two' (asks only for page; a and b are lazy, so they never run)
test two
```

---

## Q4. Scopes

1. What is the difference between a **test-scoped** and a **worker-scoped** fixture? When is each one created and destroyed?
2. Why can a worker fixture use `playwright` but not `page`?
3. You have 10 tests and run with 2 workers. How many times does a worker-scoped fixture run its setup (roughly)? Why "roughly"?

**Answer:**
1. A test-scoped fixture is created before each test and destroyed right after it. A worker-scoped fixture is created once per worker process, the first time a test in that worker needs it, and destroyed when the worker shuts down.
2. A worker fixture outlives any single test, but `page` belongs to one test (it is created and closed per test), so it does not exist yet / would be gone. `playwright` is available for the whole worker.
3. About 2 times (once per worker). "Roughly" because a failing test makes Playwright restart its worker (a new worker runs setup again), and a worker that never gets a test needing the fixture never runs it (lazy).

---

## Q5. `auto: true`

1. What does `auto: true` do?
2. Give one good use and one bad use of an automatic fixture.
3. In `scope-fixtures.ts`, why was `noPageErrors` kept in its own file instead of `api-fixtures.ts`?

**Answer:**
1. `auto: true` makes the fixture run for every test in scope even if the test does not list it.
2. Good: collecting page errors / console errors or attaching logs for all tests. Bad: an automatic fixture that does slow work or creates data (e.g. logs in or seeds the DB) that most tests do not need, or changes behaviour invisibly.
3. Because it is automatic, anything in `api-fixtures.ts` would apply to every test importing it, including pure API tests with no `page`. Keeping it in its own file makes it opt-in: only files that import that `test` get it.

---

## Q6. Find the bug

```ts
// my-fixtures.ts
export const test = base.extend<{ adminApi: APIRequestContext }>({
  adminApi: async ({ playwright }, use) => {
    const api = await playwright.request.newContext({ baseURL: API_URL });
    await api.post('/users/login', { data: ADMIN });
    await use(api);
  },
});

// brands.spec.ts
import { test, expect } from '@playwright/test';

test('list brands', async ({ adminApi }) => {
  const res = await adminApi.get('/brands');
  expect(res.ok()).toBeTruthy();
});
```

1. This test fails. Why? (Hint: what is the error message?)
2. There is a second, quieter problem inside the fixture itself. What is it, and what could it cause over a long test run?
3. Write the corrected fixture.

**Answer:**
1. `brands.spec.ts` imports `test` from `@playwright/test`, not from `my-fixtures.ts`, so `adminApi` does not exist: *"Error: Test has unknown parameter "adminApi""*. It must import `test` from `./my-fixtures`.
2. The fixture never disposes the context it created and never checks that the login succeeded. Leaked contexts accumulate memory/connections over a long run, and a failed login silently produces an unauthenticated client, so failures show up later as confusing 401s.
3. Corrected:
```ts
export const test = base.extend<{ adminApi: APIRequestContext }>({
  adminApi: async ({ playwright }, use) => {
    const api = await playwright.request.newContext({ baseURL: API_URL });
    const res = await api.post('/users/login', { data: ADMIN });
    expect(res.ok()).toBeTruthy();
    const { access_token } = await res.json();
    const authed = await playwright.request.newContext({
      baseURL: API_URL,
      extraHTTPHeaders: { Authorization: `Bearer ${access_token}` },
    });
    await api.dispose();
    await use(authed);
    await authed.dispose(); // cleanup
  },
});
// brands.spec.ts: import { test, expect } from './my-fixtures';
```

---

## Q7. Layering and teardown order

`newBrand` depends on `adminApi`, which depends on `request`. A test asks only for `newBrand`.

1. In which order are the three set up, and in which order are they torn down?
2. If the test **fails**, does `newBrand`'s cleanup still run? Why does that matter for a shared server?
3. Why does `newBrand` use `Date.now()` and `workerIndex` in the name?

**Answer:**
1. Setup: `request` → `adminApi` → `newBrand` (dependencies first). Teardown is the reverse: `newBrand` → `adminApi` → `request`.
2. Yes — code after `use()` runs whether the test passed or failed. That matters on a shared server: otherwise failed runs leave junk brands behind that pollute everyone's data and can collide with later runs.
3. Names/slugs must be unique: `Date.now()` separates runs and `workerIndex` separates parallel workers in the same millisecond, so tests (and other students on the same Toolshop) don't collide.

---

## Code task — write one fixture

Create `tests/demo-session-4/home-work/my-fixtures.ts` with a fixture called `cartPage` (or another page object of your choice) **or** `newProduct`-style test data fixture. It must:

- extend the `test` from `../fixtures` (not from `@playwright/test`),
- have setup **and** cleanup (or a clear reason why no cleanup is needed),
- be used by at least one test in `01-fixtures-task.spec.ts`.

Write 2–3 sentences below on why this belongs in a fixture and not in a `beforeEach`.

**Answer:** `newProduct`-style data is created through the API and handed to the test as a value, with its cleanup next to the creation. As a fixture, only tests that need it pay for it, the delete still runs when the test fails, and any file can reuse it; a `beforeEach` would run for every test and need outer variables to pass the data along.
