export default function AuthBrandPanel() {
  return (
    <aside className="vn-auth-panel" aria-hidden="true">
      <svg
        className="vn-auth-processor-svg"
        viewBox="0 0 380 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Top traces */}
        <path
          d="M275 180V125L245 95H220"
          stroke="#4A6B63"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="206" cy="95" r="14" stroke="#4A6B63" strokeWidth="6" />

        <path
          d="M315 180V105L285 75H275"
          stroke="#4A6B63"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="261" cy="75" r="14" stroke="#4A6B63" strokeWidth="6" />

        {/* Left traces */}
        <path
          d="M240 205H150L115 170H88"
          stroke="#4A6B63"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="74" cy="170" r="14" stroke="#4A6B63" strokeWidth="6" />

        <path
          d="M240 232H118L92 206H62"
          stroke="#4A6B63"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="48" cy="206" r="14" stroke="#4A6B63" strokeWidth="6" />

        <path
          d="M240 258H86"
          stroke="#4A6B63"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="72" cy="258" r="14" stroke="#4A6B63" strokeWidth="6" />

        <path
          d="M240 284H120L90 314H66"
          stroke="#4A6B63"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="52" cy="314" r="14" stroke="#4A6B63" strokeWidth="6" />

        <path
          d="M240 310H150L118 342H94"
          stroke="#4A6B63"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="80" cy="342" r="14" stroke="#4A6B63" strokeWidth="6" />

        {/* Bottom traces */}
        <path
          d="M275 330V385L245 415H220"
          stroke="#4A6B63"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="206" cy="415" r="14" stroke="#4A6B63" strokeWidth="6" />

        <path
          d="M315 330V405L285 435H275"
          stroke="#4A6B63"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="261" cy="435" r="14" stroke="#4A6B63" strokeWidth="6" />

        {/* Processor chip body anchored to right edge */}
        <rect
          x="240"
          y="180"
          width="160"
          height="150"
          rx="18"
          stroke="#4A6B63"
          strokeWidth="7"
          fill="#14332B"
        />
        <rect
          x="272"
          y="212"
          width="110"
          height="86"
          rx="10"
          fill="#2F4E47"
        />
      </svg>
    </aside>
  );
}
