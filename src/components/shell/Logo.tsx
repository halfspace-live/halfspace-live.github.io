import { useId } from "react";

// Original mark: a classic football, its right half lit in the brand colour:
// the "half" in Halfspace, and the half-way line between the two colours.
const MARK = "<defs> <linearGradient id=\"hs-lit-UID\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#8B93FF\"/><stop offset=\"1\" stop-color=\"#4F5BD5\"/></linearGradient> <radialGradient id=\"hs-shade-UID\" cx=\"35%\" cy=\"30%\" r=\"75%\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".28\"/><stop offset=\".55\" stop-color=\"#fff\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".2\"/></radialGradient> <clipPath id=\"hs-ball-UID\"><circle cx=\"12\" cy=\"12\" r=\"10\"/></clipPath> </defs> <g clip-path=\"url(#hs-ball-UID)\"> <rect width=\"12\" height=\"24\" fill=\"#F4F5FA\"/><rect x=\"12\" width=\"12\" height=\"24\" fill=\"url(#hs-lit-UID)\"/> <g clip-path=\"url(#hs-l-UID)\"><clipPath id=\"hs-l-UID\"><rect width=\"12\" height=\"24\"/></clipPath><g fill=\"#1C1E2B\"><path d=\"M12.00 8.70 L15.14 10.98 L13.94 14.67 L10.06 14.67 L8.86 10.98 Z\"/><path d=\"M12.00 5.95 L9.38 4.05 L10.38 0.98 L13.62 0.98 L14.62 4.05 Z\"/><path d=\"M17.75 10.13 L18.75 7.06 L21.99 7.06 L22.98 10.13 L20.37 12.03 Z\"/><path d=\"M15.56 16.89 L18.79 16.89 L19.79 19.97 L17.17 21.87 L14.56 19.97 Z\"/><path d=\"M8.44 16.89 L9.44 19.97 L6.83 21.87 L4.21 19.97 L5.21 16.89 Z\"/><path d=\"M6.25 10.13 L3.63 12.03 L1.02 10.13 L2.01 7.06 L5.25 7.06 Z\"/></g><path d=\"M12.00 8.70 L12.00 5.95 M9.38 4.05 L4.63 5.59 M14.62 4.05 L19.37 5.59 M15.14 10.98 L17.75 10.13 M18.75 7.06 L15.81 3.01 M20.37 12.03 L20.37 17.03 M13.94 14.67 L15.56 16.89 M18.79 16.89 L21.73 12.85 M14.56 19.97 L9.80 21.51 M10.06 14.67 L8.44 16.89 M9.44 19.97 L14.20 21.51 M5.21 16.89 L2.27 12.85 M8.86 10.98 L6.25 10.13 M3.63 12.03 L3.63 17.03 M5.25 7.06 L8.19 3.01\" fill=\"none\" stroke=\"#1C1E2B\" stroke-width=\"0.6\" stroke-linecap=\"butt\" stroke-linejoin=\"round\"/></g> <g clip-path=\"url(#hs-r-UID)\"><clipPath id=\"hs-r-UID\"><rect x=\"12\" width=\"12\" height=\"24\"/></clipPath><g fill=\"#22266E\"><path d=\"M12.00 8.70 L15.14 10.98 L13.94 14.67 L10.06 14.67 L8.86 10.98 Z\"/><path d=\"M12.00 5.95 L9.38 4.05 L10.38 0.98 L13.62 0.98 L14.62 4.05 Z\"/><path d=\"M17.75 10.13 L18.75 7.06 L21.99 7.06 L22.98 10.13 L20.37 12.03 Z\"/><path d=\"M15.56 16.89 L18.79 16.89 L19.79 19.97 L17.17 21.87 L14.56 19.97 Z\"/><path d=\"M8.44 16.89 L9.44 19.97 L6.83 21.87 L4.21 19.97 L5.21 16.89 Z\"/><path d=\"M6.25 10.13 L3.63 12.03 L1.02 10.13 L2.01 7.06 L5.25 7.06 Z\"/></g><path d=\"M12.00 8.70 L12.00 5.95 M9.38 4.05 L4.63 5.59 M14.62 4.05 L19.37 5.59 M15.14 10.98 L17.75 10.13 M18.75 7.06 L15.81 3.01 M20.37 12.03 L20.37 17.03 M13.94 14.67 L15.56 16.89 M18.79 16.89 L21.73 12.85 M14.56 19.97 L9.80 21.51 M10.06 14.67 L8.44 16.89 M9.44 19.97 L14.20 21.51 M5.21 16.89 L2.27 12.85 M8.86 10.98 L6.25 10.13 M3.63 12.03 L3.63 17.03 M5.25 7.06 L8.19 3.01\" fill=\"none\" stroke=\"#22266E\" stroke-width=\"0.6\" stroke-linecap=\"butt\" stroke-linejoin=\"round\"/></g> <rect width=\"24\" height=\"24\" fill=\"url(#hs-shade-UID)\"/> <path d=\"M12 2v20\" stroke=\"#0B0C14\" stroke-opacity=\".35\" stroke-width=\".5\"/> </g> <circle cx=\"12\" cy=\"12\" r=\"9.8\" fill=\"none\" stroke=\"#0B0C14\" stroke-opacity=\".28\" stroke-width=\".4\"/>";

export function Logo({ size = 22, className }: { size?: number; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden
      className={className}
      // Static, trusted markup; ids are made unique per instance.
      dangerouslySetInnerHTML={{ __html: MARK.replaceAll("UID", uid) }}
    />
  );
}
