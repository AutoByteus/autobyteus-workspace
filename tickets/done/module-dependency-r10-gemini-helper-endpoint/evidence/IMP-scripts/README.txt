Scripts that produced the IMP-* logs of autobyteus-105 (Task 98 Round 10). They read the scratch directory named in /tmp/98r10-D.txt
(lib.sh is the scratch `lib` that defines W, T, iso (env -i, private loopback-only network namespace), run and commit).
imp-before.sh                      IMP-01, IMP-02, IMP-03 (before the change)
imp-new-tests-on-base-helper.sh    IMP-04 (new cases against the old option)
imp-after-core.sh                  IMP-05, IMP-06, IMP-07, IMP-08, IMP-11, IMP-12 (called by imp-after-all.sh)
imp-after-all.sh                   the above plus IMP-09, IMP-10
imp-mutations.py                   IMP-06 (14 mutants; ONLY=M12 WITHOUT_SEAM=1 gives the M12-without-seam-test log)
imp-scope-oracle.sh, imp-tsc-sweep.sh   IMP-11, IMP-12
picked-test-files.txt              the 156 files of `pnpm test-catalog:files ts-llm ts-other` (plus the seam test), relative to autobyteus-ts
