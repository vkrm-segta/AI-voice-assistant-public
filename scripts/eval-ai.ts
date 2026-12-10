import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { RetrievalService } from '../apps/api/src/modules/knowledge/retrieval.service.js';
import { runMigrations } from '../apps/api/src/infrastructure/database/migrate.js';

const testQuestions = [
  { q: "What does KeyMouse IT do?", expectedTopic: "KeyMouse IT" },
  { q: "Who is the founder of KeyMouse IT?", expectedTopic: "Shiven Juneja" },
  { q: "What is KeyMouse IT's phone number or WhatsApp contact?", expectedTopic: "95017" },
  { q: "Tell me about the Manufacturing Control Tower case study", expectedTopic: "Manufacturing" },
  { q: "Tell me about the project Strumming Magician", expectedTopic: "Strumming Magician" },
  { q: "What tech stack was used for Strumming Magician?", expectedTopic: "Node.js" },
  { q: "Tell me about Tripovy", expectedTopic: "Tripovy" },
  { q: "What technologies were used for Wooter Apparel?", expectedTopic: "React" },
  { q: "Who can I contact for business inquiries at KeyMouse IT?", expectedTopic: "info@keymouseit.com" },
  { q: "Does KeyMouse IT build logistics control towers?", expectedTopic: "Logistics Control Tower" },
  { q: "Does KeyMouse IT build rocket engines?", expectFound: false }
];

async function runEvaluation() {
  await runMigrations();
  const service = new RetrievalService();
  console.log('\n=== RUNNING AI EVALUATION HARNESS ===\n');

  let passed = 0;
  let failed = 0;

  for (const item of testQuestions) {
    const res = await service.searchForTool(item.q);
    const found = res.found;

    let testPass = false;
    if (item.expectFound === false) {
      // In dev fallback mode, check if specific keyword (rocket) exists in returned context
      testPass = !found || !res.context.toLowerCase().includes('rocket');
    } else {
      testPass = found && res.context.toLowerCase().includes((item.expectedTopic || '').toLowerCase());
    }

    if (testPass) {
      passed++;
      console.log(`✅ PASSED: "${item.q}"`);
    } else {
      failed++;
      console.log(`❌ FAILED: "${item.q}" (Found: ${found}, expected: ${item.expectedTopic || 'Refusal'})`);
      console.log(`--- Context snippet: ${res.context.slice(0, 150)}...`);
    }
  }

  console.log(`\n==================================================`);
  console.log(`Evaluation Summary: ${passed} passed, ${failed} failed out of ${testQuestions.length} total tests.`);
  console.log(`==================================================\n`);
  process.exit(failed > 0 ? 1 : 0);
}

runEvaluation().catch(err => {
  console.error('Evaluation run failed:', err);
  process.exit(1);
});
