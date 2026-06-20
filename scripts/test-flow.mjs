const BASE = "http://localhost:3000/api/chat";

async function runFlow(turns, label) {
  console.log(`\n${"=".repeat(60)}\n${label}\n${"=".repeat(60)}`);
  const history = [];
  for (const msg of turns) {
    const res = await fetch(BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: msg, history }),
    });
    const { reply } = await res.json();
    history.push({ role: "user", content: msg });
    history.push({ role: "assistant", content: reply });
    console.log(`\nUSUARIO: ${msg}`);
    console.log(`AGENTE: ${reply}`);
    console.log("─".repeat(60));
  }
}

// Flujo 1: "claude code" — nombre informal, sin slug
await runFlow([
  "me interesa el curso de claude code",
  "ok quiero inscribirme",
  "soy María López, maria@test.com",
], "FLUJO 1 — 'claude code' (nombre informal)");

// Flujo 2: descripción vaga del curso
await runFlow([
  "quiero el curso ese de automatización sin programar",
  "perfecto, dame info",
  "me convence, quiero comprarlo. Soy Pedro Mora, pedro@test.com",
], "FLUJO 2 — descripción vaga → resolución automática");
