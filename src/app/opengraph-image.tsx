import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "CreatorCostAI — Real Cost Calculator for AI Video, Voice & Clipping Tools";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "linear-gradient(135deg, #070d19 0%, #0f172a 55%, #064e3b 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "54px",
              height: "54px",
              borderRadius: "14px",
              background: "rgba(16, 185, 129, 0.2)",
              border: "2px solid rgba(16, 185, 129, 0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#34d399",
              fontSize: "28px",
              fontWeight: 700,
            }}
          >
            $
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              fontSize: "34px",
              fontWeight: 700,
              letterSpacing: "-0.02em",
            }}
          >
            <span>CreatorCost</span>
            <span style={{ color: "#34d399" }}>AI</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              fontSize: "60px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            Know the real cost per minute before you subscribe.
          </div>
          <div style={{ display: "flex", fontSize: "26px", color: "#cbd5e1", lineHeight: 1.35 }}>
            Compare ElevenLabs, HeyGen, Synthesia, OpusClip, Descript, Murf AI, Pictory,
            Riverside and InVideo AI.
          </div>
        </div>

        <div style={{ display: "flex", gap: "24px", fontSize: "20px", color: "#94a3b8" }}>
          <span>9 AI Tools</span>
          <span>•</span>
          <span>36 Comparisons</span>
          <span>•</span>
          <span>Interactive Stack Builder</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
