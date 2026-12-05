import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: import.meta.dirname });

const config = [
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      "react/no-unescaped-entities": "off", // les apostrophes françaises sont sans danger en JSX
      "@next/next/no-img-element": "off", // les images sont déjà réencodées et réduites à l'envoi
      "import/no-anonymous-default-export": "off",
    },
  },
];

export default config;
