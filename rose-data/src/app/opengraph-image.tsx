import { ImageResponse } from "next/og";

export const alt = "Rose Data — Instant Ghana Data Bundles";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          background:
            "linear-gradient(135deg, #FFF7F9 0%, #FFF0F4 50%, #FCE7EE 100%)",
          color: "#2E1A22",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            fontSize: 24,
            fontWeight: 600,
            color: "#D64572",
            marginBottom: 24,
          }}
        >
          ROSE DATA • GHANA
        </div>
        <div
          style={{
            fontSize: 72,
            fontWeight: 700,
            lineHeight: 1.1,
            marginBottom: 24,
            color: "#2E1A22",
          }}
        >
          Data bundles, delivered with grace.
        </div>
        <div
          style={{
            fontSize: 30,
            color: "#7A5965",
            maxWidth: 820,
          }}
        >
          MTN • Telecel • AT — Instant GHS checkout via MoMo & Paystack
        </div>
      </div>
    ),
    { ...size }
  );
}