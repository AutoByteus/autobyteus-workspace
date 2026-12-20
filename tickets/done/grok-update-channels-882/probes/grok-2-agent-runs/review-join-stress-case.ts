// Architecture review round 7 (ARCH-REV-007). Case K1, added after the cases of join-own-turn-prototype.patch (it uses that patch's `probe` and `goalSteps`).
// The 1.x line was installed as 1.0.48 (install.sh 1.0.48). Run: -t "PROBE (K1|J3|J4)"
    it.runIf(unified)("PROBE K1 bursts of messages and Stop at random moments of a goal", () => probe(goalSteps(5000), async t => {
      const end = Date.now() + 40000; let sent = 1, stops = 0, late = 0, slowStop = 0; await t.until(() => t.state.runs.length >= 3);
      const bare = () => t.state.runs.filter((r: any) => /^[0-9a-f-]{36}$/.test(r.name)).length;
      while (Date.now() < end) {
        await t.sleep(Math.random() * 600);
        for (let n = 1 + Math.floor(Math.random() * 3); n > 0; n--) { sent++; t.say("ASK-" + sent); await t.sleep(30 + Math.random() * 150); }
        if (Math.random() < 0.35) {
          await t.sleep(Math.random() * 250); const before = t.count("TURN_INTERRUPTED"), at = Date.now(); t.interrupt(); stops++;
          if (Math.random() < 0.5) { await t.sleep(Math.random() * 20); sent++; late++; t.say("LATE-" + sent); }
          await t.until(() => t.count("TURN_INTERRUPTED") > before || t.open() === 0, 5000); slowStop = Math.max(slowStop, Date.now() - at);
          if (Math.random() < 0.5) { await t.sleep(300); sent++; t.say("AGAIN-" + sent); }
        }
      }
      await t.until(() => bare() >= sent, 15000); model.steps.length = 0; model.steps.push({ name: "UpdateGoal", args: { status: "complete" } }, "DONE");
      let quiet = Date.now(); await t.until(() => { if (t.open() !== 0) quiet = Date.now(); return Date.now() - quiet > 2500; }, 20000);
      const at = (type: RegExp, id: string) => t.frames.findIndex((f: any) => type.test(f.type) && f.payload.turn_id === id);
      const rows = t.frames.map((f: any, i: number) => ({ f, i })).filter((x: any) => x.f.type === "USER_MESSAGE");
      const bad = rows.filter((x: any) => { const id = x.f.payload.turn_id, a = at(/^TURN_STARTED$/, id), b = at(/^TURN_(COMPLETED|INTERRUPTED|FAILED)$/, id); return a < 0 || a > x.i || (b >= 0 && b < x.i); });
      const perTurn: Record<string, number> = {}; rows.forEach((x: any) => { perTurn[x.f.payload.turn_id] = (perTurn[x.f.payload.turn_id] ?? 0) + 1; });
      t.lines.splice(0, t.lines.length - 120);
      t.log("RESULT", JSON.stringify({ sent, ran: bare(), rows: rows.length, rowsOutsideTheirTurn: bad.length, stops, late, slowStop, open: t.open(), errors: t.count("ERROR"), failed: t.count("TURN_FAILED"),
        turns: t.count("TURN_STARTED"), interrupted: t.count("TURN_INTERRUPTED"), mostInOneTurn: Math.max(...Object.values(perTurn)) }));
    }), 110_000);

