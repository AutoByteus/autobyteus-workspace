Scripts that produced the IMP-* logs of autobyteus-106 (Task 98 Round 11). They read the scratch directory named in /tmp/98r11-D.txt
(lib.sh is the scratch `lib` that defines W, T, iso (env -i, private loopback-only network namespace), run and commit).
imp-before.sh        IMP-01, IMP-02, IMP-03 (before the change). Its first run is kept as the two *-attempt1-* logs: the unit tests ran
                     before `prepare:source` generated the Prisma client, and the emit step called `iso` inside `bash -c`, where the
                     function is not defined; both were rerun by hand (the emit step as imp-emit.sh) at the same commit.
imp-emit.sh          IMP-03 / IMP-05 emit hash (usage: imp-emit.sh before|after)
imp-after-all.sh     IMP-05 to IMP-11 after the change
imp-mutations.py     IMP-06 (11 mutants of node-visibility.ts)
imp-drift.py         IMP-07 (3 type drift probes)
imp-scope-oracle.sh  IMP-11
