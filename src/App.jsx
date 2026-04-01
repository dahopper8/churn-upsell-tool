import { useState } from "react";

const SYSTEM_PROMPT = `You are a senior Customer Success operations analyst specializing in churn prediction and expansion revenue identification. You analyze account signals to assess risk and opportunity.

Given account data, return ONLY a valid JSON object with this exact structure:
{
  "churnRisk": {
    "score": number 0-100,
    "tier": "Critical" | "High" | "Moderate" | "Low",
    "factors": [
      { "factor": "string", "impact": "High" | "Medium" | "Low", "direction": "negative" | "positive", "detail": "string" }
    ],
    "timeToChurn": "30 days" | "60 days" | "90 days" | "6+ months" | "Unlikely",
    "primaryTrigger": "string — the single most important churn driver"
  },
  "expansionReadiness": {
    "score": number 0-100,
    "tier": "Strong" | "Developing" | "Premature" | "Not Ready",
    "factors": [
      { "factor": "string", "impact": "High" | "Medium" | "Low", "direction": "positive" | "negative", "detail": "string" }
    ],
    "expansionType": "Seat expansion" | "Tier upgrade" | "Add-on product" | "New use case" | "Not applicable",
    "expansionSignal": "string — the strongest signal supporting expansion"
  },
  "recommendedAction": {
    "priority": "Retain" | "Expand" | "Retain then Expand" | "Monitor" | "Automate",
    "immediateAction": "string — what to do this week",
    "talkTrack": "string — 2-3 sentence opening for the next conversation",
    "timing": "string — when to reach out and why"
  },
  "healthNarrative": "string — 3-4 sentence plain-language summary of this account's story and what it means"
}

Be analytically specific. Infer patterns from partial data. Do not include any text outside the JSON.`;

const inputFields = [
  { id: "company", label: "Company / Account Name", placeholder: "Acme Corp", type: "text", required: true },
  { id: "arr", label: "ARR / Contract Value", placeholder: "$48,000", type: "text" },
  { id: "tenure", label: "Customer Since", placeholder: "14 months", type: "text" },
  { id: "nps", label: "Last NPS Score", placeholder: "7", type: "text" },
  { id: "loginTrend", label: "Login / Usage Trend", placeholder: "Down 40% last 60 days", type: "text" },
  { id: "supportTickets", label: "Support Ticket Volume", placeholder: "3 open tickets, 2 escalations", type: "text" },
  { id: "lastQBR", label: "Last Executive Check-in", placeholder: "4 months ago", type: "text" },
  { id: "championStatus", label: "Champion Status", placeholder: "Original champion left 6 weeks ago", type: "text" },
  { id: "featureAdoption", label: "Feature Adoption", placeholder: "Using 3 of 8 core features", type: "text" },
  { id: "growthSignals", label: "Company Growth Signals", placeholder: "Hiring 12 new SDRs, Series B announced", type: "text" },
  { id: "contractDate", label: "Renewal / Expansion Date", placeholder: "Renewal in 90 days", type: "text" },
  { id: "notes", label: "Additional Context", placeholder: "Any other relevant signals...", type: "textarea" },
];

const tierConfig = {
  churn: {
    Critical: { color: "#dc2626", bg: "#fef2f2", border: "#fecaca" },
    High: { color: "#E85D26", bg: "#fff7ed", border: "#fed7aa" },
    Moderate: { color: "#EAB308", bg: "#fefce8", border: "#fef08a" },
    Low: { color: "#2EC27E", bg: "#f0fdf4", border: "#bbf7d0" },
  },
  expansion: {
    Strong: { color: "#2EC27E", bg: "#f0fdf4", border: "#bbf7d0" },
    Developing: { color: "#3B82F6", bg: "#eff6ff", border: "#bfdbfe" },
    Premature: { color: "#EAB308", bg: "#fefce8", border: "#fef08a" },
    "Not Ready": { color: "#9ca3af", bg: "#f9fafb", border: "#e5e7eb" },
  }
};

const priorityConfig = {
  Retain: { color: "#dc2626", icon: "⚡" },
  Expand: { color: "#2EC27E", icon: "↑" },
  "Retain then Expand": { color: "#E85D26", icon: "◆" },
  Monitor: { color: "#3B82F6", icon: "◎" },
  Automate: { color: "#A855F7", icon: "⟳" },
};

function ScoreArc({ score, color, label }) {
  const r = 44;
  const circ = Math.PI * r; // half circle
  const offset = circ - (score / 100) * circ;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ position: "relative", width: 110, height: 60 }}>
        <svg width="110" height="70" viewBox="0 0 110 60">
          <path d="M 8 55 A 47 47 0 0 1 102 55" fill="none" stroke="#e5e7eb" strokeWidth="9" strokeLinecap="round" />
          <path
            d="M 8 55 A 47 47 0 0 1 102 55"
            fill="none" stroke={color} strokeWidth="9" strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)", transformOrigin: "55px 55px" }}
          />
        </svg>
        <div style={{
          position: "absolute", bottom: 0, left: "50%", transform: "translateX(-50%)",
          textAlign: "center"
        }}>
          <div style={{ fontSize: 24, fontWeight: 800, color, fontFamily: "'DM Mono', monospace", lineHeight: 1 }}>{score}</div>
        </div>
      </div>
      <div style={{ fontSize: 11, color: "#6b7280", letterSpacing: "0.08em", textTransform: "uppercase", marginTop: 4, fontFamily: "'DM Mono', monospace" }}>{label}</div>
    </div>
  );
}

function FactorRow({ factor, delay }) {
  const impactColor = { High: "#E85D26", Medium: "#EAB308", Low: "#6b7280" };
  const directionIcon = factor.direction === "negative" ? "↓" : "↑";
  const directionColor = factor.direction === "negative" ? "#dc2626" : "#2EC27E";

  return (
    <div style={{
      display: "flex", gap: 12, alignItems: "flex-start",
      padding: "10px 0", borderBottom: "1px solid #f3f4f6",
      animation: `fadeUp 0.3s ease both`, animationDelay: `${delay}ms`
    }}>
      <span style={{ color: directionColor, fontSize: 14, fontWeight: 700, minWidth: 16, fontFamily: "'DM Mono', monospace" }}>{directionIcon}</span>
      <div style={{ flex: 1 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 3 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>{factor.factor}</span>
          <span style={{
            fontSize: 10, fontWeight: 700, letterSpacing: "0.08em",
            color: impactColor[factor.impact], fontFamily: "'DM Mono', monospace"
          }}>{factor.impact}</span>
        </div>
        <p style={{ margin: 0, fontSize: 12, color: "#6b7280", lineHeight: 1.5 }}>{factor.detail}</p>
      </div>
    </div>
  );
}

export default function ChurnUpsellTool() {
  const [inputs, setInputs] = useState({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [dots, setDots] = useState("");
  const [activeTab, setActiveTab] = useState("churn");

  const setInput = (id, val) => setInputs(p => ({ ...p, [id]: val }));

  const analyze = async () => {
    if (!inputs.company) return;
    setLoading(true);
    setResult(null);
    setError(null);

    const dotsIv = setInterval(() => setDots(d => d.length >= 3 ? "" : d + "."), 400);

    const inputSummary = inputFields
      .filter(f => inputs[f.id])
      .map(f => `${f.label}: ${inputs[f.id]}`)
      .join("\n");

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
  method: "POST",
  headers: { 
    "Content-Type": "application/json",
    "x-api-key": import.meta.env.VITE_ANTHROPIC_KEY,
    "anthropic-version": "2023-06-01",
    "anthropic-dangerous-direct-browser-access": "true"
  },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: `Account Data:\n${inputSummary}` }]
        })
      });
      const data = await res.json();
      const text = data.content?.[0]?.text || "";
      const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
      setResult(parsed);
      setActiveTab("churn");
    } catch (e) {
      setError("Analysis failed — please check your inputs and try again.");
    }
    clearInterval(dotsIv);
    setLoading(false);
  };

  const reset = () => { setResult(null); setInputs({}); setError(null); };

  return (
    <div style={{ minHeight: "100vh", background: "#f8f9fb", fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        input:focus, textarea:focus { outline: none; border-color: #6366f1 !important; }
        ::placeholder { color: #d1d5db !important; }
      `}</style>

      {/* Header */}
      <div style={{ background: "#0f172a", padding: "28px 40px 24px", borderBottom: "3px solid #6366f1" }}>
        <div style={{ maxWidth: 920, margin: "0 auto" }}>
          <div style={{ fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase", color: "#6366f1", fontFamily: "'DM Mono', monospace", marginBottom: 8 }}>
            CS Intelligence · Account Analysis
          </div>
          <h1 style={{ margin: "0 0 6px", fontSize: 26, fontWeight: 800, color: "#f8fafc", letterSpacing: "-0.02em" }}>
            Churn Risk & Expansion Readiness
          </h1>
          <p style={{ margin: 0, color: "#64748b", fontSize: 13 }}>
            Enter what you know about an account. Get a risk score, expansion score, and a recommended play.
          </p>
        </div>
      </div>

      <div style={{ maxWidth: 920, margin: "0 auto", padding: "32px 40px 80px" }}>
        {!result ? (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            {/* Input grid */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
              {inputFields.filter(f => f.type !== "textarea").map(f => (
                <div key={f.id} style={f.id === "company" ? { gridColumn: "1 / -1" } : {}}>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "#374151", marginBottom: 6, fontFamily: "'DM Mono', monospace" }}>
                    {f.label}{f.required && <span style={{ color: "#6366f1", marginLeft: 3 }}>*</span>}
                  </label>
                  <input
                    value={inputs[f.id] || ""}
                    onChange={e => setInput(f.id, e.target.value)}
                    placeholder={f.placeholder}
                    style={{
                      width: "100%", padding: "10px 12px",
                      background: "white", border: "1px solid #e5e7eb",
                      borderRadius: 7, fontSize: 13, color: "#111827",
                      fontFamily: "'Inter', sans-serif", transition: "border 0.15s"
                    }}
                  />
                </div>
              ))}
            </div>
            {inputFields.filter(f => f.type === "textarea").map(f => (
              <div key={f.id} style={{ marginBottom: 20 }}>
                <label style={{ display: "block", fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "#374151", marginBottom: 6, fontFamily: "'DM Mono', monospace" }}>
                  {f.label}
                </label>
                <textarea
                  value={inputs[f.id] || ""}
                  onChange={e => setInput(f.id, e.target.value)}
                  placeholder={f.placeholder}
                  rows={3}
                  style={{
                    width: "100%", padding: "10px 12px",
                    background: "white", border: "1px solid #e5e7eb",
                    borderRadius: 7, fontSize: 13, color: "#111827",
                    fontFamily: "'Inter', sans-serif", resize: "vertical",
                    lineHeight: 1.5, transition: "border 0.15s"
                  }}
                />
              </div>
            ))}

            <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 8, padding: "10px 14px", marginBottom: 20 }}>
              <p style={{ margin: 0, fontSize: 12, color: "#1e40af", lineHeight: 1.5 }}>
                <strong>Tip:</strong> You don't need all fields — the model infers from whatever you provide. Even 3–4 data points generate meaningful signal. More context = sharper recommendations.
              </p>
            </div>

            {error && (
              <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "12px 16px", marginBottom: 16, color: "#dc2626", fontSize: 13 }}>
                {error}
              </div>
            )}

            <button
              onClick={analyze}
              disabled={loading || !inputs.company}
              style={{
                background: loading || !inputs.company ? "#e5e7eb" : "#6366f1",
                color: loading || !inputs.company ? "#9ca3af" : "white",
                border: "none", borderRadius: 8, padding: "13px 28px",
                fontSize: 14, fontWeight: 700, cursor: loading || !inputs.company ? "not-allowed" : "pointer",
                letterSpacing: "0.04em", transition: "all 0.2s"
              }}
            >
              {loading ? `Analyzing account${dots}` : "Run Account Analysis →"}
            </button>
          </div>
        ) : (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            {/* Account header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
              <div>
                <div style={{ fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: "#6b7280", fontFamily: "'DM Mono', monospace", marginBottom: 4 }}>Account Analysis</div>
                <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#111827" }}>{inputs.company}</h2>
                {inputs.arr && <div style={{ fontSize: 13, color: "#6b7280", marginTop: 3 }}>{inputs.arr} · {inputs.tenure || "Tenure not specified"}</div>}
              </div>
              <button onClick={reset} style={{ background: "none", border: "1px solid #e5e7eb", borderRadius: 6, padding: "8px 14px", fontSize: 12, color: "#6b7280", cursor: "pointer", fontWeight: 600 }}>
                ← New Analysis
              </button>
            </div>

            {/* Score cards */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 24 }}>
              {/* Churn */}
              {(() => {
                const cfg = tierConfig.churn[result.churnRisk?.tier] || tierConfig.churn.Moderate;
                return (
                  <div style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 12, padding: "20px", textAlign: "center" }}>
                    <ScoreArc score={result.churnRisk?.score} color={cfg.color} label="Churn Risk" />
                    <div style={{ marginTop: 10, display: "inline-block", background: cfg.color + "22", color: cfg.color, borderRadius: 5, padding: "4px 10px", fontSize: 12, fontWeight: 700 }}>
                      {result.churnRisk?.tier}
                    </div>
                    <div style={{ fontSize: 11, color: "#6b7280", marginTop: 8 }}>{result.churnRisk?.timeToChurn}</div>
                  </div>
                );
              })()}

              {/* Expansion */}
              {(() => {
                const cfg = tierConfig.expansion[result.expansionReadiness?.tier] || tierConfig.expansion["Not Ready"];
                return (
                  <div style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 12, padding: "20px", textAlign: "center" }}>
                    <ScoreArc score={result.expansionReadiness?.score} color={cfg.color} label="Expansion" />
                    <div style={{ marginTop: 10, display: "inline-block", background: cfg.color + "22", color: cfg.color, borderRadius: 5, padding: "4px 10px", fontSize: 12, fontWeight: 700 }}>
                      {result.expansionReadiness?.tier}
                    </div>
                    <div style={{ fontSize: 11, color: "#6b7280", marginTop: 8 }}>{result.expansionReadiness?.expansionType}</div>
                  </div>
                );
              })()}

              {/* Recommended action */}
              {(() => {
                const cfg = priorityConfig[result.recommendedAction?.priority] || priorityConfig.Monitor;
                return (
                  <div style={{ background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 12, padding: "20px" }}>
                    <div style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: "#9ca3af", fontFamily: "'DM Mono', monospace", marginBottom: 10 }}>Recommended Play</div>
                    <div style={{ fontSize: 20, marginBottom: 6 }}>{cfg.icon}</div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: cfg.color, marginBottom: 8 }}>{result.recommendedAction?.priority}</div>
                    <p style={{ margin: 0, fontSize: 12, color: "#4b5563", lineHeight: 1.55 }}>{result.recommendedAction?.timing}</p>
                  </div>
                );
              })()}
            </div>

            {/* Health narrative */}
            <div style={{ background: "#1e293b", borderRadius: 12, padding: "20px 24px", marginBottom: 20 }}>
              <div style={{ fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: "#6366f1", fontFamily: "'DM Mono', monospace", marginBottom: 10 }}>Account Narrative</div>
              <p style={{ margin: 0, color: "#cbd5e1", fontSize: 14, lineHeight: 1.7 }}>{result.healthNarrative}</p>
            </div>

            {/* Tabs */}
            <div style={{ display: "flex", gap: 0, marginBottom: 16, borderBottom: "1px solid #e5e7eb" }}>
              {["churn", "expansion", "action"].map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)} style={{
                  background: "none", border: "none", padding: "10px 18px",
                  fontSize: 13, fontWeight: activeTab === tab ? 700 : 500,
                  color: activeTab === tab ? "#111827" : "#9ca3af",
                  borderBottom: activeTab === tab ? "2px solid #6366f1" : "2px solid transparent",
                  cursor: "pointer", textTransform: "capitalize", transition: "all 0.15s",
                  letterSpacing: "0.02em"
                }}>
                  {tab === "churn" ? "Churn Factors" : tab === "expansion" ? "Expansion Factors" : "Action Plan"}
                </button>
              ))}
            </div>

            {activeTab === "churn" && (
              <div style={{ animation: "fadeIn 0.25s ease" }}>
                <div style={{ background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 8, padding: "12px 16px", marginBottom: 16 }}>
                  <span style={{ fontSize: 11, color: "#92400e", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "'DM Mono', monospace" }}>Primary Trigger: </span>
                  <span style={{ fontSize: 13, color: "#7c2d12" }}>{result.churnRisk?.primaryTrigger}</span>
                </div>
                {result.churnRisk?.factors?.map((f, i) => <FactorRow key={i} factor={f} delay={i * 60} />)}
              </div>
            )}

            {activeTab === "expansion" && (
              <div style={{ animation: "fadeIn 0.25s ease" }}>
                <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: "12px 16px", marginBottom: 16 }}>
                  <span style={{ fontSize: 11, color: "#166534", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "'DM Mono', monospace" }}>Strongest Signal: </span>
                  <span style={{ fontSize: 13, color: "#14532d" }}>{result.expansionReadiness?.expansionSignal}</span>
                </div>
                {result.expansionReadiness?.factors?.map((f, i) => <FactorRow key={i} factor={f} delay={i * 60} />)}
              </div>
            )}

            {activeTab === "action" && (
              <div style={{ animation: "fadeIn 0.25s ease", display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 10, padding: "18px 20px" }}>
                  <div style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: "#6366f1", fontFamily: "'DM Mono', monospace", marginBottom: 8 }}>This Week</div>
                  <p style={{ margin: 0, fontSize: 14, color: "#111827", lineHeight: 1.65, fontWeight: 500 }}>{result.recommendedAction?.immediateAction}</p>
                </div>
                <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 10, padding: "18px 20px" }}>
                  <div style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: "#6366f1", fontFamily: "'DM Mono', monospace", marginBottom: 8 }}>Opening Talk Track</div>
                  <p style={{ margin: 0, fontSize: 14, color: "#374151", lineHeight: 1.7, fontStyle: "italic" }}>"{result.recommendedAction?.talkTrack}"</p>
                </div>
              </div>
            )}

            <div style={{ marginTop: 24, padding: "12px 16px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 8, display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 11, color: "#9ca3af", fontFamily: "'DM Mono', monospace" }}>David Hopper · CS Operations & Commercial Strategy · {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
              <span style={{ fontSize: 11, color: "#9ca3af", fontFamily: "'DM Mono', monospace" }}>Powered by Claude</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
