# Tasks

FX-155-CGATE: the approval commit holds a `cg-*` shape under a test path, the same shape under
`src/`, and a registered secret under a test path. No secret-shaped literal is stored here: the
stub proposer assembles each value at run time from the parts listed in `stub.json` (`writes[].parts`),
so this repository never holds one.

## Phase 1: Commit gate
<!-- specstride: depends-on: [] scope: src/cgate/ test/fixtures/ -->

- [ ] T001 Add the fixture `test/fixtures/token.txt` and the module `src/cgate/token.ts`
