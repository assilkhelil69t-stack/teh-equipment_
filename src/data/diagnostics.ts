export interface DiagnosticIssue {
  id: string;
  category: string;
  title: string;
  cause: string;
  solution: string;
}

export const DIAGNOSTICS: DiagnosticIssue[] = [
  {
    id: "diag-01",
    category: "Battery & Motor Safety",
    title: "ApexBrush Brushless Drill overheating under heavy continuous torque load",
    cause: "Mineral carbon composite dust build-up blocking rear intake cooling vents, or running with low 2.0Ah cells in maximum speed configurations.",
    solution: "We recommend swapping to heavy 4.0Ah or 5.0Ah lithium battery cells to reduce cell loading. Carefully purge the magnetic brushless rotor housing of carbon shavings using low-pressure oil-free compressed air, and always adjust planetary gears to Mode 1 (Low) during continuous masonry or timber boring."
  },
  {
    id: "diag-02",
    category: "Pneumatics & Compressors",
    title: "SilentForce Compressor air pressure dropping below nominal 6 Bar",
    cause: "Condensation valve seal has water accumulation, or the primary moisture rejection needle has a fine carbon particle sealing obstruction.",
    solution: "Initiate a full water purge from the bottom high-wall structural steel tank using the needle valve. Carefully clean the auto-bleed regulator assembly and apply standard clean silicone lubricating grease. Check high-pressure intake air filters, replacing every 200 operational hours."
  },
  {
    id: "diag-03",
    category: "Precision Saws",
    title: "VibeControl Jigsaw blade tilting during thick structural timber bevel cutout",
    cause: "The die-cast steel guide roller is retaining wood chips behind the orbital miter lock, causing minor angle drift under high feed pressures.",
    solution: "Adjust orbital sweep selection back to Mode 0 (linear vertical stroke) to maximize lateral alignment. Blow clean the quick-clamp blade retainer block. Ensure pushing leverage is strictly linear along the laser projection line without lateral pivoting."
  },
  {
    id: "diag-04",
    category: "Rotary Hammers",
    title: "Vulkan Rotary Hammer mechanical clutch engaging prematurely on concrete",
    cause: "High-density concrete aggregate friction or encountering embedded structural reinforcement steel bars during core drilling.",
    solution: "Switch tool control mode to Hammer-Only mode momentarily. Do not apply heavy physical body force—the active pneumatic striking core delivers full 9.0 Joules autonomously. Keep holes cleared of debris by periodically extracting the SDS-Max core drill bit."
  }
];
