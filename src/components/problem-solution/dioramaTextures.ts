import * as THREE from "three";

const BUBBLE_LINES = [
  "Is this still available??",
  "Sold!! sorry",
  "Price?",
  "Anyone has a cycle?",
  "DM me fast!",
  "Check scroll up",
];

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  draw(ctx);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export interface DioramaTextTextures {
  bubbles: THREE.CanvasTexture[];
  signpostCard: THREE.CanvasTexture;
  hostelSigns: Record<"Limbdi" | "GSMC" | "Rajputana" | "P.C. Ray", THREE.CanvasTexture>;
  dispose: () => void;
}

let cached: DioramaTextTextures | null = null;

export function getDioramaTextTextures(): DioramaTextTextures {
  if (cached) return cached;

  const bubbles = BUBBLE_LINES.map((text, idx) =>
    makeCanvasTexture(256, 96, (ctx) => {
      const isUrgent = idx === 0 || idx === 1;
      ctx.fillStyle = isUrgent ? "#4a1f2b" : "#2d2638";
      ctx.fillRect(0, 0, 256, 96);
      ctx.strokeStyle = isUrgent ? "#ff6f91" : "#9b6a3a";
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, 250, 90);

      ctx.fillStyle = "#f4efe6";
      ctx.font = "bold 20px 'Space Grotesk', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 128, 48, 228);
    })
  );

  const signpostCard = makeCanvasTexture(320, 140, (ctx) => {
    ctx.fillStyle = "#f4efe6";
    ctx.fillRect(0, 0, 320, 140);
    ctx.strokeStyle = "#7a4a2b";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 310, 130);

    ctx.fillStyle = "#2ecc5f";
    ctx.fillRect(20, 20, 108, 28);
    ctx.fillStyle = "#0b0a12";
    ctx.font = "bold 16px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("AVAILABLE", 74, 34);

    ctx.fillStyle = "#17141d";
    ctx.font = "bold 26px 'Space Grotesk', system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Engg Maths book", 20, 74);

    ctx.fillStyle = "#7a4a2b";
    ctx.font = "bold 22px system-ui, sans-serif";
    ctx.fillText("₹200 · Limbdi", 20, 108);
  });

  const makeHostelSign = (label: string, accent: string) =>
    makeCanvasTexture(256, 80, (ctx) => {
      ctx.fillStyle = "#5a3720";
      ctx.fillRect(0, 0, 256, 80);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, 250, 74);

      ctx.fillStyle = "#f4efe6";
      ctx.font = "bold 30px 'Space Grotesk', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 128, 42);
    });

  const hostelSigns = {
    Limbdi: makeHostelSign("Limbdi", "#ff7aa2"),
    GSMC: makeHostelSign("GSMC", "#ff9e4f"),
    Rajputana: makeHostelSign("Rajputana", "#ffd23f"),
    "P.C. Ray": makeHostelSign("P.C. Ray", "#7ad7ff"),
  };

  cached = {
    bubbles,
    signpostCard,
    hostelSigns,
    dispose: () => {
      bubbles.forEach((t) => t.dispose());
      signpostCard.dispose();
      Object.values(hostelSigns).forEach((t) => t.dispose());
    },
  };

  return cached;
}
