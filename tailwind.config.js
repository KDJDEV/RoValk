/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ["./src**/*.{html,js}"],
    theme: {
      extend: {
        colors: {
          theme: '#4608AD',
          lightTheme: "#6D3CBE",
          secondary:"#475569"
        },
        boxShadow: {
          'lg': 'rgba(99, 99, 99, 0.2) 0px 2px 8px 0px',
        }
      },
    },
    plugins: [require("daisyui")],
    daisyui: {
      themes: [
        {
          mytheme: {
            primary: "#4608AD",
            secondary: "#475569",
            "base-100": "#ffffff",
            neutral: "#3d4451",
          }
        },
      ]
    }
  }
  
