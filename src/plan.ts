import 'dotenv/config';
import Anthropic from '@anthropic-ai/sdk';
import {check, z} from 'zod';
import { zodOutputFormat} from '@anthropic-ai/sdk/helpers/zod.mjs';

const MODEL = 'claude-haiku-5-5';

const story = process.argv.slice(2).join('').trim();
if(!story){
    console.error('Usage:npm run plan "As a shopper, I can remove items from my cart"');
    process.exit(1);
}

const Scenario =z.object({
    title: z.string(),
    type: z.enum(['positive', 'negative', 'edge']),
    steps: z.array(z.string()),
    expected:z.string(),
});
const TestPlan = z.object ({ scenarios: z.array(Scenario)});

const SYSTEM_PROMPT = `you are a Senior QA Engineer writing a test plan for a web application. Given a user story, write test scenarios that a tester could run by hand.
Rules:
- Cover the happy path(positive), invalid input and error handling (negative), and boundaries or unusual situations (edge).
- Write 5 to 8 scenarios. prefer FileSystemWritableFileStream, meaningful tests over many near duplicates
- Each Step is one concrete action a tester performs
- "expected" describes one observable result the tester can check
- only test behavior the story describes or clearly implies
DO not invent features`;

const client = new Anthropic();
const response = await client.messages.parse({
  model: MODEL,
  max_tokens: 16000,
  system: SYSTEM_PROMPT,
  messages: [{ role: 'user', content: `User story:\n${story}` }],
  output_config: { format: zodOutputFormat(TestPlan) },
});

// 4. Use the result
const plan = response.parsed_output;
if (!plan) {
  console.error(`No test plan came back (stop reason: ${response.stop_reason}).`);
  process.exit(1);
}

console.log(`\nTest plan for: ${story}\n`);
plan.scenarios.forEach((scenario, i) => {
  console.log(`${i + 1}. [${scenario.type.toUpperCase()}] ${scenario.title}`);
  scenario.steps.forEach((step, j) => console.log(`   ${j + 1}) ${step}`));
  console.log(`   Expected: ${scenario.expected}\n`);
});

// Stretch goal: see what the call used, so you get a feel for cost
console.log(`Tokens used: ${response.usage.input_tokens} in, ${response.usage.output_tokens} out`);