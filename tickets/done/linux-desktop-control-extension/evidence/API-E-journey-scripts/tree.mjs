import { gql } from './env.mjs'
import { team } from './team.mjs'
const t = await gql('query($teamRunId:String!){ getTeamRunResumeConfig(teamRunId:$teamRunId){ executionTree } }', { teamRunId: team().teamRunId })
console.log(JSON.stringify(t.getTeamRunResumeConfig.executionTree).slice(0, 2500))
