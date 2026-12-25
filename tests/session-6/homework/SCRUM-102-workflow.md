# SCRUM-102 workflow — from user story to spec files

To run it, open `tests/session-6/qa-workflow-playwright-mcp-agent` in Claude Code or in VS Code (Copilot), then
paste one step at a time. `README.md` (next to this file) shows how to start each tool.

**Author:** phuongtnguyen (KMS Playwright training)
**Tool and model:** GitHub Copilot in VS Code (Copilot SDK agent); model as selected in the chat model picker
**Goal:** Spec files that cover every AC of SCRUM-102 (AC1–AC6, AC3a), written in the existing framework layers, plus an
AC → test → file table, without placing more than 2 orders per run.
**User story:** `.github/agents/user-stories/SCRUM-102-toolshop-checkout-story.md`

All paths are relative to `tests/session-6/qa-workflow-playwright-mcp-agent`.

## Before you run

Check each item. If one is false, **stop and tell the person**; do not rebuild or "fix" the setup yourself.

1. `git branch --show-current` prints `hw/s6`. Otherwise stop: never work on `main`.
2. `node_modules/` exists. If not, ask the person to run `npm install`.
3. `.env` exists with `BASE_URL` and the `TEST_TOOLSHOP_CUSTOMER1_*` / `TEST_TOOLSHOP_CUSTOMER2_*` values (`…_NAME` is the full
   name Toolshop greets, e.g. `Jane Doe`). `.env` is gitignored: never print its passwords or commit it.
4. `curl -s -o /dev/null -w "%{http_code}" $BASE_URL` answers `200`. If not, the shared host is down: stop.
5. The `playwright-test` MCP server is connected and the planner, generator and healer agents are listed.
6. `npm run preflight` is green **before** you start, so any later failure is yours.
7. None of the target spec files exists yet (list in step 3). If one exists, ask before overwriting it.

## Guardrails

These apply to every step and every agent. Paste them at the top of every agent chat.

- **Shared environment.** At most **2 orders per run**, both from `order-confirmation.spec.ts`. Planner, generator and
  healer **never click the final Confirm** while exploring. No load, no security tests, no loops that add many products.
- **Accounts.** Log in to the demo accounts only. Never change a password or profile. Never send a wrong password to a demo
  account (it locks for the cohort); test the rejected sign-in with `createUnknownEmail(uniqueId)`.
- **Never turn a test green by making it weaker.** No removed or loosened assertion, no `.catch`, no `{ force: true }`, no
  `test.skip`/`test.fixme` without a written reason. If the app does not do what the story says, keep the assertion, wrap the
  test in `test.fail()` with `tc(id, { issue: 'DEF-xx: …' })` and report the bug.
- **Framework rules.** Read `.github/skills/toolshop-playwright-framework/SKILL.md` and `specs/FRAMEWORK-GUIDE.md` first. No
  locators and no `page.goto` in specs; they live in page objects (`elements = {}`). No `waitForTimeout`, no bare numeric
  timeouts (use `Wait.*`), no `test.only`. Reuse `CheckoutFlow`, the fixtures (`ui`, `checkout`, `catalogue`, `guest`,
  `customer`, `uniqueId`), the templates and the constants in `models/checkout-messages.const.ts`; do not write them again.
- **Files you may change:** the new spec files listed in step 3, `specs/SCRUM-102-homework-test-plan.md`, and, only when a
  missing piece is needed: a new `products/toolshop/pages/*.page.ts` (+ one line in `toolshop.index.ts`), a method on
  `CheckoutFlow`, a model/template/const. **Never change:** `playwright.config.ts`, `products/toolshop/projects.ts`
  (retries, workers, timeouts, projects), `.github/agents/*`, `.claude/agents/*`, `.env.example`, the two SCRUM-101 demo specs,
  `specs/toolshop-checkout-test-plan.md`, `reports/`.
- **Git.** Never `git add`, commit, push, create a branch or open a pull request. The person does that after the review.

---

## Step 1 — Read the story

- **Input:** `.github/agents/user-stories/SCRUM-102-toolshop-checkout-story.md`, the skill and `specs/FRAMEWORK-GUIDE.md`.
- **Output:** an answer in the chat only (no file): the ACs, business rules, known issues and the scope below.
- **Done when:** the answer lists AC1, AC2, AC3, AC3a, AC4, AC5, AC6; BR1–BR8; Known Issues 1 and 2; and says which ACs
  are tested without an order (all but AC6). I can tick every AC of the story against it.
- **Stop and ask when:** the story file is missing or an AC is unclear or contradicts a business rule.

**Scope:** every AC and BR; no manual exploratory step and no commit. Out of scope: load and security tests, Firefox
(Chromium only for the homework), registration and password reset.

**Prompt:**

```
Read .github/agents/user-stories/SCRUM-102-toolshop-checkout-story.md, .github/skills/toolshop-playwright-framework/SKILL.md
and specs/FRAMEWORK-GUIDE.md. Do not open specs/toolshop-checkout-test-plan.md and do not change any file.
Summarise in at most 25 bullets: the ACs (AC1, AC2, AC3, AC3a, AC4, AC5, AC6), business rules 1-8, the two known issues, the
exact messages, and which ACs need a real order. Then list which pages, flows, fixtures and constants already exist in
products/toolshop/ and which page is missing for AC6 (the Invoices page).
```

## Step 2 — Plan (`playwright-test-planner`)

- **Input:** the story (path above), `products/toolshop/seed.spec.ts`, the skill. **Not** `specs/toolshop-checkout-test-plan.md`.
- **Output:** `specs/SCRUM-102-homework-test-plan.md`: scenarios with ids `TC-<ac>.<n>`, steps, exact expected
  messages, test data, and an **AC → scenario table** at the top.
- **Done when:** every AC and every BR appears in the table with at least one scenario; the table has a row for AC1 (quantity
  above 1, out of stock), AC2 (totals, change, delete), AC3 (valid, rejected), AC3a (empty, invalid, valid + empty address),
  AC4 (lookup, mandatory field), AC5 (5 methods, 1 invalid value each for Credit Card, Bank Transfer, Gift Card, values kept),
  AC6 (guest order, logged-in order + invoice); Known Issue 1 has its own scenario; no scenario needs more than 1 order; the
  plan names the spec file of every scenario. Check with `grep -c "^| " specs/SCRUM-102-homework-test-plan.md`.
- **Stop and ask when:** the app is not reachable; a scenario would need a 3rd order, a wrong password for a demo account or a
  change of account data; the planner wants to click the final Confirm.

**Prompt:**

```
Use the playwright-test-planner agent. Read .github/skills/toolshop-playwright-framework/SKILL.md first and follow the guardrails
of tests/session-6/homework/SCRUM-102-workflow.md. Use products/toolshop/seed.spec.ts as the seed.
Explore http://45.77.169.70:4200 (BASE_URL) to plan the ACs of .github/agents/user-stories/SCRUM-102-toolshop-checkout-story.md.
While exploring: use guest checkout or the demo accounts for logging in only; NEVER click the final "Confirm" on step 4 and
never send a wrong password to a demo account; use an email like unknown+<n>@example.com for the rejected sign-in.
Write the plan to specs/SCRUM-102-homework-test-plan.md. Do not read specs/toolshop-checkout-test-plan.md.
Start the file with an AC -> scenario table (AC | scenario id | spec file under products/toolshop/specs/ | needs an order?).
Use these spec files: regression/cart/add-to-cart.spec.ts (AC1), regression/cart/cart.spec.ts (AC2),
regression/auth/sign-in.spec.ts (AC3), regression/guest/guest-checkout.spec.ts (AC3a),
regression/billing/billing-address.spec.ts (AC4), regression/payment/payment.spec.ts (AC5),
integration/orders/order-confirmation.spec.ts (AC6: exactly one guest order and one logged-in order, nothing else places an order).
Each scenario: id TC-<ac>.<n>, steps, expected result with the exact message from the story, data. Cover boundaries and the
negative values of the story. Add one scenario for Known Issue 1 that asserts what SHOULD happen (Confirm disabled on an
untouched empty form). Use at most 10 scenarios per spec file. If something in the app differs from the story, note it as DEF-<n>
in the plan; do not change the expected result.
```

## Step 3 — Generate (`playwright-test-generator`)

- **Input:** `specs/SCRUM-102-homework-test-plan.md`, the story's Technical Notes, the skill, and the existing code in
  `products/toolshop/` (`flows/checkout.flow.ts`, `fixtures/toolshop.fixture.ts`, `pages/`, `models/`).
- **Output:** these 7 spec files under `products/toolshop/specs/` (and, only if needed, one page object and flow methods):
  `regression/cart/add-to-cart.spec.ts` (AC1), `regression/cart/cart.spec.ts` (AC2), `regression/auth/sign-in.spec.ts` (AC3),
  `regression/guest/guest-checkout.spec.ts` (AC3a), `regression/billing/billing-address.spec.ts` (AC4),
  `regression/payment/payment.spec.ts` (AC5), `integration/orders/order-confirmation.spec.ts` (AC6).
- **Done when:** every plan scenario has a test whose title starts with its `TC-<id>:`; `npm run typecheck` is clean; each
  describe has `@toolshop`, `@UI`, a domain tag and `@SCRUM-102`, plus `jira` and `ac` annotations; Known Issue 1 is one test
  with `test.fail()` and an `issue`; specs contain no `page.getBy`, `page.locator`, `page.goto`, `waitForTimeout`.
- **Stop and ask when:** a scenario needs something the framework does not have and that is not a page object, a flow method or a
  model; a test would place a third order; the generator wants to edit a file outside the list in the guardrails.

**Missing page object (AC6).** There is no page object for `/account/invoices`. The generator must **create**
`products/toolshop/pages/invoices.page.ts` (a class extending `ToolshopBasePage` with `elements = {}`, an `open()` method that
uses `ToolshopUrls.invoices`, and a row locator found by invoice number), add `export { InvoicesPage as invoicesPage } from './invoices.page';`
to `pages/toolshop.index.ts`, and use it as `ui.toolshop.invoicesPage`. A locator never goes into the spec.

**Finding my invoice (AC6).** The demo accounts are shared by the whole cohort, so the top row may belong to someone else. The
test reads the invoice number from the confirmation message and finds the row by that number, then checks street, date and
total in that row. It never asserts "first row".

**Prompt:**

```
Use the playwright-test-generator agent. This is generate mode: do NOT click the final "Confirm" while you explore; the only
tests that place orders are TC-6.1 and TC-6.2, and you do not run them. Follow the guardrails of
tests/session-6/homework/SCRUM-102-workflow.md and read .github/skills/toolshop-playwright-framework/SKILL.md first.
Read specs/SCRUM-102-homework-test-plan.md and the Technical Notes of the story. Write one spec file per AC:
regression/cart/add-to-cart.spec.ts (AC1), regression/cart/cart.spec.ts (AC2), regression/auth/sign-in.spec.ts (AC3),
regression/guest/guest-checkout.spec.ts (AC3a), regression/billing/billing-address.spec.ts (AC4),
regression/payment/payment.spec.ts (AC5), integration/orders/order-confirmation.spec.ts (AC6), all under products/toolshop/specs/.
Already exists, so reuse it and do not write it again: fixtures test/expect from fixtures/toolshop.fixture.ts (ui, checkout,
catalogue, guest, customer, uniqueId), CheckoutFlow (addToCart, openCart, proceedFromCart, signInOnStep2, submitRejectedLogin,
continueAsGuest, proceedAsGuestToBilling, fillBillingAddress, proceedToPayment, reachPaymentAsGuest, payWith,
expectFieldRejected, confirmOrder), pages cartPage, productPage, signInStepPage, guestStepPage, billingAddressPage, paymentPage,
MESSAGES and PAYMENT_ERRORS, createUnknownEmail, money/lineTotal. Products always come from catalogue.inStock()/outOfStock().
Describe tags: ['@toolshop', '@UI', '<domain tag>', '@SCRUM-102'] (use @auth for sign-in), annotation jira + ac; each test uses
tc('TC-<id>') and its title starts with "TC-<id>: ". Look at products/toolshop/specs/regression/cart/add-to-cart-demo.spec.ts
for the style (Arrange / Act / Assert comments only). Do not change the two SCRUM-101 demo specs.
There is no page object for the Invoices page (/account/invoices): create products/toolshop/pages/invoices.page.ts
(extends ToolshopBasePage, elements = {}, open(), an invoiceRow(invoiceNumber) locator), and add one line to pages/toolshop.index.ts.
In TC-6.2 find the invoice by the number shown in the confirmation message, never by "first row": the demo accounts are shared.
Known Issue 1: one test that asserts Confirm is DISABLED on an untouched empty Credit Card form, with test.fail() and
tc(id, { issue: 'KI-1: ...' }). For any other app behaviour that contradicts the story, do the same with a DEF-<n> issue; never
weaken an assertion. Do not run the tests; run only `npm run typecheck`.
```

## Step 4 — Check without the app

- **Input:** the files written in step 3.
- **Output:** a short list in the chat: command, result, and every problem found. Problems in generated files are fixed in
  those files only.
- **Done when:** `npm run typecheck` and `npm run test:unit` both exit 0. `test:unit` includes the layout rules and the tag lint, and
  lists the generated tests without running them. `npx playwright test --list --project=toolshop-regression --project=toolshop-integration --grep @SCRUM-102`
  lists one entry per plan scenario (29 in my run).
- **Stop and ask when:** the same error remains after 2 fixes, or fixing it needs a change outside the allowed files.

**Prompt:**

```
Run `npm run typecheck`, then `npm run test:unit`, then
`npx playwright test --list --project=toolshop-regression --project=toolshop-integration --grep @SCRUM-102`.
Do not run any test. For each error, fix it in the generated spec, page object or flow (layout rule, tag, annotation, import,
type). Do not change playwright.config.ts, projects.ts or any lint rule. Stop after two fix attempts per error and report it.
Finish with the three results and the number of listed tests compared with the plan.
```

## Step 5 — Run and heal (`playwright-test-healer`)

- **Input:** the 7 spec files, `.env`, the plan.
- **Output:** a short list in the chat: for every test, pass / fail / `test.fail()` with the reason. A failing test is fixed or
  gets a written reason (defect, environment, or open question).
- **Done when:** (1) `npm run preflight` is green; (2)
  `npx playwright test --project=toolshop-regression --grep @SCRUM-102 --repeat-each=3` has no failure; (3) the integration
  project ran **once** (`--project=toolshop-integration --grep @SCRUM-102`, 2 orders) and passed; (4) no assertion was
  weakened (the person checks the diff).
- **Stop and ask when:** a test still fails after **2 heal attempts**; the cause is the app, not the test; an environment error
  (ENV-01: connection reset, `Login failed`) appears more than twice in a row; the healer wants to change a file outside the
  allowed list, a timeout or a retry, or to run the integration project a second time.

**What the healer may change:** the failing spec, page objects, flows, models. Locator problems go to the page object, timing to
the flow, data to the template or fixture. **What it must not do:** weaken or delete an assertion, add `waitForTimeout`, use
`{ force: true }`, `test.skip`, `.only`, or change retries, workers, timeouts or projects. A real app defect keeps its
assertion and gets `test.fail()` + `issue`.

**Prompt:**

```
Use the playwright-test-healer agent. Follow the guardrails of tests/session-6/homework/SCRUM-102-workflow.md.
1. Run `npx playwright test --project=toolshop-regression --grep @SCRUM-102 --repeat-each=3` (no orders).
2. For each failing test: read the error and the trace, find the cause, fix it in the layer where it lives (spec, page object, flow).
   Maximum 2 attempts per test. Allowed files: the 7 SCRUM-102 specs, products/toolshop/pages, flows, models.
3. If the application does not do what the story says, do NOT change the expectation: keep it, add test.fail() and
   tc(id, { issue: 'DEF-<n>: <what is wrong>' }) and report it. If the server reset the connection (ENV-01), say so; do not
   change timeouts or retries.
4. Run `npx playwright test --project=toolshop-integration --grep @SCRUM-102` ONCE (it places 2 orders). Do not repeat it.
5. Finish with: results per test, what you changed in which file, every defect (DEF-n), and every test you could not heal.
```

## Step 6 — Report coverage

- **Input:** the plan, the 7 spec files and the results of step 5.
- **Output:** the table below, filled in, plus the defects found. Nothing else is written to disk.
- **Done when:** every AC of the Part B list has a row; every test of the plan appears in exactly one row; the result column
  comes from the step 5 run, not from memory; every gap is named, with the reason.
- **Stop and ask when:** an AC has no test; the results of step 5 are missing or older than the last change of a spec.

**Prompt:**

```
Do not change any file. Read the 7 spec files and the results of the last runs. Fill in a table with the columns
AC | Tests (TC ids) | Spec file | Result (pass / test.fail() with issue / not run) | Gap. One row per AC (AC1, AC2, AC3, AC3a, AC4,
AC5, AC6). Name every gap (a scenario of the plan that is not automated, or an AC point that no assertion checks) and every defect
(DEF-n, KI-n) with its test. Do not claim a result that you did not see in a run.
```

| AC | Tests (TC ids) | Spec file (`products/toolshop/specs/…`) | Result | Gap |
|---|---|---|---|---|
| AC1 | TC-1.1, 1.2, 1.3, 1.4 | `regression/cart/add-to-cart.spec.ts` | 4 pass | Quantity limits 1 and 99 are not tested |
| AC2 | TC-2.1, 2.2, 2.3 | `regression/cart/cart.spec.ts` | 3 pass | BR2 (empty cart cannot proceed) not tested |
| AC3 | TC-3.1, 3.2, 3.3 | `regression/auth/sign-in.spec.ts` | 3 pass (TC-3.3 flaky, ENV-01) | "Already logged in" on entering step 2 is not tested; the wrong-password case is deliberately not run on a demo account |
| AC3a | TC-3a.1, 3a.2, 3a.3, 3a.4 | `regression/guest/guest-checkout.spec.ts` | 4 pass | A full guest order is in AC6 (TC-6.1) |
| AC4 | TC-4.1, 4.2, 4.3, 4.4, 4.5 | `regression/billing/billing-address.spec.ts` | 4 pass + TC-4.4 `test.fail()` (DEF-01: Street behaves as mandatory) | Only City is tried as a missing mandatory field; Postal code, House number, State are not |
| AC5 | TC-5.1 – 5.8 | `regression/payment/payment.spec.ts` | 7 pass + TC-5.8 `test.fail()` (KI-1) | Known Issue 2 (window of a few hundred ms) and 25-character Gift Card (DEF-02, input is cut) are not tested; Buy Now Pay Later fields only checked for presence |
| AC6 | TC-6.1, 6.2 | `integration/orders/order-confirmation.spec.ts` | 2 pass (2 orders) | Only Credit Card (guest) and Bank Transfer (logged in) are paid; the other methods are not ordered, to stay within 2 orders |

---

## Run log

| Run | Steps | What went wrong | What I changed in the workflow | Fixed by hand? |
|---|---|---|---|---|
| 1 | 2–5 (plan and specs written in one Copilot session) | (a) The AC4 test "Street is optional" went red: the app disables Proceed when Street is empty, which contradicts BR5 (DEF-01). (b) `.env` did not exist, so no toolshop test could start. (c) AC6 has no Invoices page object. | Step 3 now says what to do for a missing page object and how to find my invoice; step 5 says a contradiction with the story becomes `test.fail()` + `issue`, never a softer assertion; "Before you run" checks `.env` and the host first. | Yes: `.env` created by hand (gitignored). The page object, the flow method `reachPaymentAsCustomer` and the specs were written by the assistant in the same session, not by separate agent chats. |
| 2 | 5 (`--repeat-each=3`, 81 runs) | TC-3.3 (rejected sign-in) failed 1 of 3 and then 2 of 6 repeats: the shared host did not answer the login request within the 30 s test timeout (ENV-01). It passed 8 of 8 on the next run. | Step 5 says: an environment error more than twice in a row is a stop-and-ask, not a reason to change timeouts or retries. | No. The test and flow are unchanged; the flake is reported, not hidden. |
| 3 | 5 (final `--repeat-each=3`) | None: 81 / 81 passed, then 2 / 2 integration tests passed (2 orders). | Strengthened TC-1.3 (see Review). | One edit by hand (TC-1.3). |

**Not done as the workflow describes:** I did not start three separate agent chats. I played the planner, generator and healer
in one session and followed the prompts above as the instructions. I read `specs/FRAMEWORK-GUIDE.md` (it mentions DEF-01,
DEF-02 and DEF-04), but not `specs/toolshop-checkout-test-plan.md`, before writing my own plan.

## Differences from the reference workflow (`QAEnd2EndPromptFile.md`)

1. **Left out the manual exploratory step, the report and step 7 (commit, push, pull request).** The goal here is spec files;
   the plan is explored by the planner, and committing is done by a person after review.
2. **Spec locations and layers.** The reference says "organise scripts in `products/toolshop/`" and "use `page.goto('/...')`".
   The framework now requires `specs/regression|integration/<domain>/…`, no `page.goto` and no locators in specs, a page
   object for every screen (so the Invoices page object is created) and the `ui`/`checkout`/`catalogue` fixtures.
3. **Healing limits.** The reference says "adjust assertions" and "repeat until all pass". Mine caps heal attempts at 2, lists the
   files the healer may change and forbids weakening an assertion.
4. **No `-c playwright.toolshop.config.ts`** and no "edit `playwright.config.ts` to set `baseURL`": this folder has its own config
   and the agents must not change it. The reference also runs Firefox; mine runs Chromium (plus `--repeat-each=3`).
5. **Order budget.** The reference runs the full suite in step 4 and 5 (many orders). Mine allows 2 orders per run, only from
   `order-confirmation.spec.ts`, and only one run of the integration project.

## Review

**Tests I broke on purpose** (each change was undone afterwards)

| Test | What I broke | The error I got |
|---|---|---|
| TC-1.2 (AC1) | Removed `productPage.setQuantity(3)`, so the product is added with quantity 1 | `expect(locator).toHaveText(expected) failed` — Expected: "3", Received: "1" (cart badge) |
| TC-2.3 (AC2) | Removed `cart.deleteItem(first.name)` | `expect(locator).toBeVisible() failed` — element(s) not found: the "Product deleted." toast never appears |
| TC-4.3 (AC4) | Removed the step that empties City | `expect(locator).toBeDisabled() failed` — Expected: disabled, Received: enabled (Proceed to checkout) |

**The weak spot I fixed:** TC-1.3 (second product) only checked the badge total `3`, so a bug that counted the badge but lost
a product in the cart would pass. It now opens the cart and checks each row's quantity (`2` and `1`).
