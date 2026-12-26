import { type CareerAnalysisResult } from "@/lib/types";

export interface AssistantReply {
  content: string;
  references: string[];
}

export async function generateAssistantReply(
  question: string,
  analysis: CareerAnalysisResult | null,
  consentGiven: boolean,
  preferredProvider?: string
): Promise<AssistantReply> {
  if (!analysis) {
    return {
      content:
        "I don't have a career analysis on file yet. Upload your resume and pick a target job role in Onboarding so I can answer questions using your actual skills, gaps, and roadmap.",
      references: ["Onboarding required"],
    };
  }

  const q = question.toLowerCase();
  const missingEssential = analysis.skills.filter((s) => s.category === "missing_essential");
  const needsImprovement = analysis.skills.filter((s) => s.category === "needs_improvement");
  const possessed = analysis.skills.filter((s) => s.category === "possessed");
  const inferred = analysis.skills.filter((s) => s.evidence_source === "inferred");
  const activeProjects = analysis.projects.filter((p) => p.status !== "completed");
  const nextRoadmapWeek = analysis.roadmap.find((w) => w.modules.some((m) => !m.completed)) || analysis.roadmap[0];
  const activeProvider =
    preferredProvider && preferredProvider !== "local-intelligent"
      ? preferredProvider
      : process.env.AI_PROVIDER || "local-intelligent";

  // Try external Gemini LLM if configured AND consented
  if (consentGiven && process.env.GEMINI_API_KEY && activeProvider === "gemini") {
    try {
      const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
      const systemContext = `You are Careerly's Career Assistant. Answer concisely and honestly using ONLY this user's actual analysis context. Never fabricate achievements or guarantee employment. Every recommendation should clarify: what's missing, why it matters, and what to do next.
Context:
- Target Role: ${analysis.target_role}
- Estimated Readiness: ${analysis.readiness_score}/100 (estimate only, not a hiring prediction)
- Skill Match: ${analysis.skill_match_score}%
- Possessed Skills: ${possessed.map((s) => s.skill_name).join(", ") || "None"}
- Needs Improvement: ${needsImprovement.map((s) => `${s.skill_name} (${s.current_level}%->${s.required_level}%)`).join(", ") || "None"}
- Missing Essential Skills: ${missingEssential.map((s) => s.skill_name).join(", ") || "None"}
- AI-Inferred Skills: ${inferred.map((s) => s.skill_name).join(", ") || "None"}
- Next Recommended Project: ${activeProjects[0]?.title || "None"}
- Next Roadmap Week: ${nextRoadmapWeek ? `Week ${nextRoadmapWeek.week}: ${nextRoadmapWeek.title}` : "None"}

User question: ${question}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": process.env.GEMINI_API_KEY,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: systemContext }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 600 },
          }),
          signal: AbortSignal.timeout(20000),
        }
      );

      if (res.ok) {
        const json = await res.json();
        const parts: Array<{ text?: string; thought?: boolean }> =
          json.candidates?.[0]?.content?.parts || [];
        const text = parts.find((p) => !p.thought && typeof p.text === "string")?.text;
        if (text && typeof text === "string") {
          return {
            content: text.trim(),
            references: [
              `Target: ${analysis.target_role}`,
              `Readiness Estimate: ${analysis.readiness_score}/100`,
              `Source: Gemini (${model}) + Your Analysis`,
            ],
          };
        }
      }
    } catch {
      // Fall back smoothly to grounded deterministic advisor
    }
  }

  // Try external OpenAI LLM if configured AND consented
  if (consentGiven && process.env.OPENAI_API_KEY && process.env.AI_PROVIDER === "openai") {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          temperature: 0.3,
          messages: [
            {
              role: "system",
              content: `You are Careerly's Career Assistant. Answer concisely and honestly using ONLY this user's actual analysis context. Never fabricate achievements or guarantee employment. Every recommendation should clarify: what's missing, why it matters, and what to do next.\nContext: Target Role=${analysis.target_role}, Readiness=${analysis.readiness_score}/100 (estimate), Missing Essential=${missingEssential.map((s) => s.skill_name).join(", ")}, Needs Improvement=${needsImprovement.map((s) => s.skill_name).join(", ")}, Possessed=${possessed.map((s) => s.skill_name).join(", ")}, Next Project=${activeProjects[0]?.title || "None"}.`,
            },
            { role: "user", content: question },
          ],
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (res.ok) {
        const json = await res.json();
        const text = json.choices?.[0]?.message?.content;
        if (text) {
          return {
            content: text,
            references: [
              `Target: ${analysis.target_role}`,
              `Readiness Estimate: ${analysis.readiness_score}/100`,
              "Source: OpenAI + Your Career Analysis",
            ],
          };
        }
      }
    } catch {
      // Fall back smoothly to grounded deterministic advisor
    }
  }

  // Grounded local intelligent advisor answering strictly from the user's real analysis
  if (/first|next|start|focus|priority|this week|today/.test(q)) {
    const top = missingEssential[0] || needsImprovement[0] || analysis.skills[0];
    const proj = activeProjects[0];
    const lines = [
      `Based on your **${analysis.target_role}** analysis (estimated readiness: **${analysis.readiness_score}/100**), here is your highest-leverage next step:`,
      top
        ? `\n1. **What to focus on:** ${top.skill_name} (${top.current_level}% → ${top.required_level}% target, priority: ${top.priority}).\n2. **Why it matters:** ${top.why_it_matters}\n3. **What to do next:** ${top.what_to_do_next}`
        : `\nYour core skill baseline is solid! Move straight to portfolio proof and mock interviews.`,
      proj
        ? `\n\nOnce you're comfortable with the basics, reinforce it immediately by starting **"${proj.title}"** (${proj.difficulty}, ~${proj.estimated_hours} hrs).`
        : "",
    ];
    return {
      content: lines.join(""),
      references: [
        top ? `Skill Gap: ${top.skill_name}` : "Skill Assessment",
        nextRoadmapWeek ? `Roadmap Week ${nextRoadmapWeek.week}` : "Roadmap",
      ],
    };
  }

  if (/missing|gap|weak|lack/.test(q)) {
    if (missingEssential.length === 0 && needsImprovement.length === 0) {
      return {
        content: `Great news — no essential gaps were detected in your **${analysis.target_role}** analysis. Focus on deepening your advanced projects and interview storytelling.`,
        references: ["Skill Gap Analysis"],
      };
    }
    const items = [
      ...missingEssential.map((s) => `- **${s.skill_name}** (Missing Essential) — ${s.why_it_matters} *Next:* ${s.what_to_do_next}`),
      ...needsImprovement.slice(0, 3).map((s) => `- **${s.skill_name}** (Needs Improvement: ${s.current_level}% → ${s.required_level}%) — *Next:* ${s.what_to_do_next}`),
    ];
    return {
      content: `Here are the exact gaps holding back your **${analysis.target_role}** readiness:\n\n${items.join("\n\n")}\n\nNote: We separated explicitly evidenced skills (${possessed.length}) from inferred skills (${inferred.length}) so nothing is assumed without proof.`,
      references: [
        `Missing Essential: ${missingEssential.length}`,
        `Needs Improvement: ${needsImprovement.length}`,
      ],
    };
  }

  if (/project|portfolio|build/.test(q)) {
    if (activeProjects.length === 0) {
      return {
        content: `You have already marked all recommended projects completed! Consider reanalysing an updated resume or exploring an advanced extension of your flagship work.`,
        references: ["Recommended Projects"],
      };
    }
    const list = activeProjects
      .slice(0, 3)
      .map(
        (p, i) =>
          `${i + 1}. **${p.title}** (${p.difficulty}, ~${p.estimated_hours} hrs)\n   - Covers: ${p.skills_covered.join(", ")}\n   - Expected outcome: ${p.expected_outcome}\n   - First step: ${p.what_to_do_next}`
      )
      .join("\n\n");
    return {
      content: `Here are the best projects to prove your **${analysis.target_role}** readiness:\n\n${list}`,
      references: activeProjects.slice(0, 2).map((p) => `Project: ${p.title}`),
    };
  }

  if (/resume|ats|bullet|cv|improve/.test(q)) {
    const failedAts = analysis.resume_improvements.ats_checklist.filter((c) => !c.passed);
    const missingKw = analysis.resume_improvements.keyword_suggestions
      .filter((k) => k.status === "missing")
      .slice(0, 5)
      .map((k) => k.keyword);
    return {
      content: `Here is what to improve on your resume **without fabricating any experience**:\n\n- **ATS Checks Needing Attention (${failedAts.length}):** ${
        failedAts.length > 0
          ? failedAts.map((c) => `${c.label} (${c.fix || c.detail})`).join("; ")
          : "All core structural checks passed!"
      }\n- **Keywords to earn & include later:** ${
        missingKw.length > 0 ? missingKw.join(", ") : "Most target keywords already appear."
      }\n- **Action verb tip:** Check your **Resume Builder / Improvements** page for line-by-line rewrites grounded in your actual bullet points.`,
      references: ["ATS Checklist", "Resume Improvements"],
    };
  }

  if (/score|readiness|why|how.*calculat/.test(q)) {
    const breakdownLines = analysis.score_breakdown
      .map((b) => `- **${b.label}:** ${b.score}/100 (weight ${Math.round(b.weight * 100)}% → contributes ${b.weighted_contribution} pts)`)
      .join("\n");
    return {
      content: `Your estimated readiness score for **${analysis.target_role}** is **${analysis.readiness_score}/100**. It is calculated transparently from your resume evidence:\n\n${breakdownLines}\n\n*Important:* ${analysis.score_disclaimer} You can adjust these weights anytime in **My Career Analysis** or **Settings**.`,
      references: ["Transparent Scoring Formula", `Analysis ID: ${analysis.id.slice(0, 8)}`],
    };
  }

  if (/roadmap|week|plan|schedule/.test(q)) {
    const summary = analysis.roadmap
      .slice(0, 4)
      .map((w) => `- **Week ${w.week} (${w.estimated_hours} hrs):** ${w.title} — ${w.modules.map((m) => m.skill_name).join(", ")}`)
      .join("\n");
    return {
      content: `Your personalized roadmap spans **${analysis.roadmap.length} structured week(s)** tailored to your gaps:\n\n${summary}\n\nEvery module links to real official documentation or free learning resources and includes a hands-on assignment.`,
      references: [`Roadmap (${analysis.roadmap.length} weeks)`],
    };
  }

  if (/interview|prepare|prep/.test(q)) {
    const top2 = [...missingEssential, ...needsImprovement].slice(0, 2);
    return {
      content: `To prepare effectively for **${analysis.target_role}** interviews:\n\n1. **Prepare project walkthroughs** covering your actual resume projects: what problem you solved, why you chose your stack, and what broke.\n2. **Close conceptual blind spots:** ${
        top2.length > 0 ? top2.map((s) => `${s.skill_name} (${s.what_to_do_next})`).join(" ") : "Practice deeper system trade-offs."
      }\n3. **Explain gaps honestly:** If asked about a skill not on your resume, explain how you'd approach it and mention what you're actively building in your roadmap.`,
      references: ["Interview Readiness", ...top2.map((s) => `Gap: ${s.skill_name}`)],
    };
  }

  // Default helpful grounded response
  return {
    content: `Here is a quick snapshot of your **${analysis.target_role}** profile:\n\n- **Readiness Estimate:** ${analysis.readiness_score}/100 (Skill Match: ${analysis.skill_match_score}%)\n- **Possessed Skills:** ${possessed.length}\n- **Needs Improvement:** ${needsImprovement.length}\n- **Missing Essential:** ${missingEssential.length}\n- **Top Next Step:** ${analysis.next_actions[0]?.title || "Review your roadmap"}\n\nTry asking me *"What should I learn first?"*, *"Explain my readiness score"*, *"Which project should I build next?"*, or *"How can I improve my resume?"*`,
    references: [`Target: ${analysis.target_role}`, "Executive Summary"],
  };
}
