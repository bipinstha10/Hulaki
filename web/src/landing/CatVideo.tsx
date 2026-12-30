export function CatVideo() {
  return (
    <svg className="cat-video" viewBox="0 0 216 330">
      <rect width="216" height="330" fill="#274267" />
      <circle cx="156" cy="70" r="30" fill="#FBE3A6" />
      <g fill="#FBE3A6">
        <circle cx="40" cy="46" r="2.500" />
        <circle cx="84" cy="88" r="2" />
        <circle cx="104" cy="34" r="2.500" />
        <circle cx="30" cy="118" r="2" />
      </g>
      <path fill="#1D3353" d="M0 190L52 130L98 178L150 120L216 186V330H0z" />
      <path fill="#C9854A" d="M0 226H216V286H0z" />
      <path fill="#17283F" d="M0 284H216V330H0z" />
      <g fill="#10151F">
        <path
          className="tail"
          d="M124 214C142 204 134 178 148 170C154 167 158 173 153 177C144 186 154 212 130 224z"
        />
        <path d="M66 214C74 202 118 200 130 210C136 218 134 230 131 236L134 256H126L120 238H88L82 256H74L74 236C66 234 62 224 66 214z" />
        <path d="M48 192L52 178L61 186H70L79 178L82 194C84 208 76 216 65 216C54 216 46 206 48 192z" />
      </g>
      <g fill="#F4B52E">
        <circle cx="59" cy="198" r="3" />
        <circle cx="72" cy="198" r="3" />
      </g>
      <path fill="#fff" d="M18 302L30 309L18 316z" />
      <rect x="40" y="307" width="158" height="4" rx="2" fill="#4C6385" />
      <rect x="40" y="307" width="70" height="4" rx="2" fill="#fff" />
    </svg>
  );
}
