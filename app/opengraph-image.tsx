import { ImageResponse } from "next/og";

// @vercel/og runs on the edge runtime (its default for opengraph-image).
export const runtime = "edge";
export const alt = "UNoviA Consulting — Strategic Financial & Business Advisory";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(135deg, #0F2B5B 0%, #14366f 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontSize: 28,
            letterSpacing: 6,
            textTransform: "uppercase",
            color: "#C5A55A",
          }}
        >
          UNoviA Consulting
        </div>
        <div
          style={{
            marginTop: 28,
            fontSize: 72,
            fontWeight: 700,
            lineHeight: 1.1,
            maxWidth: 980,
          }}
        >
          Strategic Financial &amp; Business Advisory
        </div>
        <div
          style={{
            marginTop: 28,
            fontSize: 30,
            color: "#c9d3e6",
            maxWidth: 900,
          }}
        >
          Wealth · Tax · GST · Virtual CFO · Business Consulting
        </div>
        <div
          style={{
            marginTop: 48,
            fontSize: 26,
            color: "#C5A55A",
          }}
        >
          unovia.in
        </div>
      </div>
    ),
    { ...size }
  );
}
