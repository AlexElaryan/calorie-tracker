import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#28745D",
      dark: "#1E5B49",
      light: "#E5F1EC",
      contrastText: "#FFFFFF",
    },
    secondary: {
      main: "#C88D36",
      light: "#FBF2E3",
    },
    background: {
      default: "#F6F8F6",
      paper: "#FFFFFF",
    },
    text: {
      primary: "#202B26",
      secondary: "#738078",
    },
    divider: "#E7ECE8",
    success: {
      main: "#3D8B68",
      light: "#E8F4ED",
    },
  },
  shape: {
    borderRadius: 14,
  },
  typography: {
    fontFamily: '"Inter", "Segoe UI", Roboto, Arial, sans-serif',
    h4: {
      fontWeight: 700,
      letterSpacing: "-0.035em",
    },
    h5: {
      fontWeight: 700,
      letterSpacing: "-0.025em",
    },
    h6: {
      fontWeight: 700,
      letterSpacing: "-0.02em",
    },
    button: {
      textTransform: "none",
      fontWeight: 600,
    },
  },
  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
        },
      },
    },
  },
});
