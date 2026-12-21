import { useId } from "react";

type Props = {
  part: "frames" | "entry" | "gutter" | "deck" | "roof" | "profile";
  color: string;
  oak?: boolean;
  seam?: boolean;
  flat?: boolean;
};

// Project the frame and each rebate onto the same slightly angled plane.
function panel(left: number, top: number, right: number, bottom: number) {
  function point(x: number, y: number) {
    return x + "," + (50 + (y - 50) * (1 + (x - 60) * 0.0025));
  }
  return [
    point(left, top),
    point(right, top),
    point(right, bottom),
    point(left, bottom),
  ].join(" ");
}

export function FinishProduct({ part, color, oak, seam, flat }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const paint = (id: string) => "url(#" + uid + id + ")";
  const finish = oak ? paint("oak") : color;
  const door = part === "entry";
  const left = door ? 35 : 16;
  const right = door ? 81 : 98;
  const sashes = door
    ? [[left + 3, right - 3]]
    : [
        [left + 3, 55],
        [56, right - 3],
      ];
  return (
    <svg
      data-product=""
      data-material={part}
      viewBox="0 0 120 100"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={uid + "light"} x2=".85" y2="1">
          <stop stopColor="#fff" stopOpacity=".24" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".02" />
          <stop offset="1" stopColor="#172228" stopOpacity=".15" />
        </linearGradient>
        <linearGradient id={uid + "glass"} x1="0" x2=".65" y2="1">
          <stop stopColor="#b5c7d2" />
          <stop offset=".52" stopColor="#e9f1f3" />
          <stop offset="1" stopColor="#c9d6d8" />
        </linearGradient>
        <linearGradient id={uid + "metal"}>
          <stop stopColor="#6d7476" />
          <stop offset=".35" stopColor="#fcfdfc" />
          <stop offset=".65" stopColor="#c4c7c7" />
          <stop offset="1" stopColor="#5a5e60" />
        </linearGradient>
        <radialGradient id={uid + "shadow"}>
          <stop stopColor="#192423" stopOpacity=".26" />
          <stop offset="1" stopColor="#192423" stopOpacity="0" />
        </radialGradient>
        <pattern
          id={uid + "oak"}
          patternUnits="userSpaceOnUse"
          width="13"
          height="85"
        >
          <rect width="13" height="85" fill={color} />
          <path
            d="M1 0Q3 30 1 85M4 0Q3 49 4 85M6 0C6 50 4 58 6 85M11 0Q9 40 11 85"
            stroke="#432008"
            strokeOpacity=".33"
            strokeWidth=".65"
            fill="none"
          />
          <path
            d="M2 0V85M7 0Q10 35 7 85M10 0V85"
            stroke="#ffdf94"
            strokeOpacity=".35"
            strokeWidth="1.25"
            fill="none"
          />
        </pattern>
      </defs>
      <ellipse cx="60" cy="93" rx="56" ry="5" fill={paint("shadow")} />
      {part === "frames" || door ? (
        <g>
          <path
            d={`M${right} ${door ? 5 : 3}l5 2v${door ? 86 : 90}l-5 2Z`}
            fill={finish}
          />
          <path
            d={`M${right} ${door ? 5 : 3}l5 2v${door ? 86 : 90}l-5 2Z`}
            fill="#122028"
            opacity=".32"
          />
          <polygon
            points={panel(left, 7, right, 93)}
            fill={finish}
            stroke="#1119"
            strokeWidth=".8"
          />
          <polygon points={panel(left, 7, right, 93)} fill={paint("light")} />
          {sashes.map(([l, r]) => (
            <g key={l}>
              <polygon
                points={panel(l, 10, r, 90)}
                stroke="#172125"
                strokeWidth="1.3"
                fill={finish}
              />
              <polygon
                points={panel(l + 0.6, 10.6, r - 0.6, 89.4)}
                stroke="#fff5"
                strokeWidth=".65"
                fill={paint("light")}
              />
              {!door && (
                <>
                  <polygon
                    points={panel(l + 4, 15, r - 4, 85)}
                    stroke="#1b2428"
                    strokeWidth="1.35"
                    fill={paint("glass")}
                  />
                  <polygon
                    points={panel(l + 4, 15, r - 4, 85)}
                    fill="none"
                    stroke="#0001"
                    strokeWidth="3"
                  />
                  <path
                    d={`M${l + 5} 40l${r - l - 10} -16v15l-${r - l - 10} 16Z`}
                    fill="#fff"
                    opacity=".32"
                  />
                  <path
                    d={`M${l + 5} 59l${r - l - 10} -16`}
                    stroke="#fff"
                    opacity=".42"
                    strokeWidth="2"
                  />
                </>
              )}
            </g>
          ))}
          {door ? (
            <>
              <path d="M45 34H49V37H45ZM45 62H49V65H45Z" fill="#414345" />
              <rect
                x="44"
                y="31"
                width="2.8"
                height="37"
                rx="1"
                fill={paint("metal")}
                stroke="#0006"
                strokeWidth=".5"
              />
              <circle cx="43" cy="54" r="1.35" fill="#c6c8c8" stroke="#333" />
              <path d="M36 91L81 93V95L36 93Z" fill="#838484" />
            </>
          ) : (
            <>
              <rect
                x="56.5"
                y="47"
                width="3"
                height="6"
                rx="1"
                fill="#353b3b"
              />
              <rect
                x="56.8"
                y="48"
                width="2.4"
                height="12"
                rx="1"
                fill={paint("metal")}
              />
            </>
          )}
        </g>
      ) : part === "gutter" ? (
        <g transform="translate(0 3) rotate(-17 60 50)">
          <path d="M10 31H94L110 52H26Z" fill={color} />
          <path d="M10 31H94L110 52H26Z" fill="#0005" />
          <path d="M10 31Q10 66 29 70H112V49H47Q42 80 10 31" fill={color} />
          <path
            d="M10 31Q10 66 29 70H112V49H47Q42 80 10 31"
            fill={paint("light")}
          />
          <path
            d="M10 31Q24 78 47 49"
            stroke={color}
            strokeWidth="4"
            fill="none"
          />
          <path
            d="M10 31Q24 78 47 49H112M10 31H94"
            stroke="#fff8"
            strokeWidth="1.5"
            fill="none"
          />
          <path d="M47 52H112M46 69H112" stroke="#0004" strokeWidth="2.5" />
          <path d="M45 57H112" stroke="#fff3" strokeWidth="4" />
        </g>
      ) : (
        <g transform="matrix(.78 .18 -.31 .63 34 8)">
          <path d="M0 94H106V101H0Z" fill={color} />
          <path d="M0 94H106V101H0Z" fill="#0005" />
          {Array.from({ length: flat ? 1 : 6 }, (_, i) => {
            const w = flat ? 106 : 17.65;
            return (
              <g key={i} transform={`translate(${i * w} 0)`}>
                <rect width={w} height="94" fill={finish} />
                <rect width={w} height="94" fill={paint("light")} />
                <path d="M0 0V94" stroke="#0007" strokeWidth={seam ? 4 : 1.6} />
                <path
                  d="M1.5 0V94"
                  stroke="#fff6"
                  strokeWidth={seam ? 1.8 : 1}
                />
              </g>
            );
          })}
          {!oak &&
            !seam &&
            !flat &&
            [22, 46, 70].map((y) => (
              <g key={y}>
                <path d={`M0 ${y}H106`} stroke="#0006" strokeWidth="3" />
                <path d={`M0 ${y + 2}H106`} stroke="#fff4" />
              </g>
            ))}
        </g>
      )}
    </svg>
  );
}
