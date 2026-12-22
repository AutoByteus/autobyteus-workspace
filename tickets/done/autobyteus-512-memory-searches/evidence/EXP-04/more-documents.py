import sys,os
M=sys.argv[1]+'/memory/semantic'
def w(p,s): os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'w').write(s)
w(M+'/team-local-agent%3Amarketing-team%3Asocial-media-writer/writing-rules.md','# Writing rules for the founder\n\n## Length\n\nKeep every text under 120 words. The founder rejects anything longer.\n')
w(M+'/team-local-agent%3Aarticle-team%3Aarticle-reviewer/review-lessons.md','# Review lessons\n\n## Outlines of articles\n\nThe founder wants the target length of an article also in reading minutes, at 200 words a minute. An outline without it is sent back.\n')
w(M+'/release-engineer/checklist.md','# Release checklist\n\nTag the version, then publish the installer.\n')
