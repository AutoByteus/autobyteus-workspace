set -u
R=$PWD; K=autobyteus-application-devkit; P=$R/applications/brief-studio
rm -rf $TMPDIR/data-once; mkdir -p $TMPDIR/data-once
( timeout 90 node $R/$K/dist/cli.js start --project-root $P --autobyteus $R/autobyteus-server-ts --port 47321 --data-dir $TMPDIR/data-once > $TMPDIR/once.out 2>&1; echo "cli exit $?" >> $TMPDIR/once.out ) 
echo "lines: $(wc -l < $TMPDIR/once.out)"; grep -v "Successfully registered\|Registered required\|Registering" $TMPDIR/once.out | head -60 | cut -c1-220
echo ...; tail -8 $TMPDIR/once.out | cut -c1-220
