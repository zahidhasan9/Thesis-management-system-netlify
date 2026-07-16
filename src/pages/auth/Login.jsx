// import { useEffect, useState } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import { toast } from "sonner";

// import axios from "../../api/axios";
// import AuthPageShell from "../../components/AuthPageShell";

// const redirectByRole = (navigate, role) => {
//   if (role === "student") navigate("/student", { replace: true });
//   else if (role === "supervisor") navigate("/supervisor", { replace: true });
//   else if (role === "evaluator" || role === "third_evaluator") {
//     navigate("/evaluator", { replace: true });
//   } else if (role === "admin") navigate("/admin", { replace: true });
// };

// export default function Login() {
//   const navigate = useNavigate();

//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [rememberMe, setRememberMe] = useState(false);
//   const [loading, setLoading] = useState(false);

//   useEffect(() => {
//     try {
//       const storedUser = localStorage.getItem("user");

//       if (storedUser) {
//         redirectByRole(navigate, JSON.parse(storedUser).role);
//       }
//     } catch {
//       localStorage.removeItem("user");
//     }
//   }, [navigate]);

//   const login = async (event) => {
//     event.preventDefault();

//     if (!email.trim() || !password) {
//       toast.error("Please enter email and password");
//       return;
//     }

//     setLoading(true);

//     try {
//       const response = await axios.post("/auth/login", {
//         email,
//         password,
//       });

//       localStorage.setItem("user", JSON.stringify(response.data));

//       toast.success("Login successful");

//       redirectByRole(navigate, response.data.role);
//     } catch (error) {
//       const data = error.response?.data;

//       if (data?.code === "EMAIL_NOT_VERIFIED") {
//         toast.error(data.message, {
//           action: {
//             label: "Resend",
//             onClick: () =>
//               navigate(
//                 `/verify-email-sent?email=${encodeURIComponent(
//                   data.email || email.trim().toLowerCase(),
//                 )}`,
//               ),
//           },
//         });
//       } else {
//         toast.error(data?.message || "Login failed");
//       }
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <AuthPageShell
//       title="Welcome Back"
//       description="Login with your verified and approved account."
//       footer={
//         <>
//           <span className="text-sm text-slate-600">
//             Don't have an account?{" "}
//           </span>

//           <Link
//             className="text-sm font-semibold text-blue-600 hover:text-blue-700"
//             to="/register"
//           >
//             Register
//           </Link>
//         </>
//       }
//     >
//       <form className="space-y-4" onSubmit={login}>
//         <label className="block">
//           <span className="mb-1 block text-sm font-medium text-slate-700">
//             Email Address
//           </span>

//           <input
//             autoComplete="email"
//             className="
//             h-11
//             w-full
//             rounded-lg
//             border
//             border-slate-300
//             px-3
//             text-sm
//             outline-none
//             transition
//             focus:border-blue-500
//             focus:ring-4
//             focus:ring-blue-100
//             "
//             onChange={(event) => setEmail(event.target.value)}
//             required
//             type="email"
//             value={email}
//             placeholder="Enter your email"
//           />
//         </label>

//         <label className="block">
//           <span className="mb-1 block text-sm font-medium text-slate-700">
//             Password
//           </span>

//           <input
//             autoComplete="current-password"
//             className="
//             h-11
//             w-full
//             rounded-lg
//             border
//             border-slate-300
//             px-3
//             text-sm
//             outline-none
//             transition
//             focus:border-blue-500
//             focus:ring-4
//             focus:ring-blue-100
//             "
//             onChange={(event) => setPassword(event.target.value)}
//             required
//             type="password"
//             value={password}
//             placeholder="Enter your password"
//           />
//         </label>

//         <div className="flex items-center justify-between text-sm">
//           <label className="flex items-center gap-2 text-slate-600">
//             <input
//               checked={rememberMe}
//               className="
//               h-4
//               w-4
//               rounded
//               border-slate-300
//               "
//               onChange={(event) => setRememberMe(event.target.checked)}
//               type="checkbox"
//             />
//             Remember me
//           </label>

//           <Link
//             className="
//             font-semibold
//             text-blue-600
//             hover:text-blue-700
//             "
//             to="/forgot-password"
//           >
//             Forgot password?
//           </Link>
//         </div>

//         <button
//           className="
//           h-11
//           w-full
//           rounded-lg
//           bg-blue-600
//           text-sm
//           font-semibold
//           text-white
//           transition
//           hover:bg-blue-700
//           disabled:cursor-not-allowed
//           disabled:opacity-60
//           "
//           disabled={loading}
//           type="submit"
//         >
//           {loading ? "Logging in..." : "Login"}
//         </button>
//       </form>
//     </AuthPageShell>
//   );
// }

import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import axios from "../../api/axios";
import AuthPageShell from "../../components/AuthPageShell";

const SERVER_CHECK_ATTEMPTS = 15;
const SERVER_CHECK_INTERVAL = 3000;

const delay = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const redirectByRole = (navigate, role) => {
  if (role === "student") {
    navigate("/student", { replace: true });
  } else if (role === "supervisor") {
    navigate("/supervisor", { replace: true });
  } else if (role === "evaluator" || role === "third_evaluator") {
    navigate("/evaluator", { replace: true });
  } else if (role === "admin") {
    navigate("/admin", { replace: true });
  } else {
    navigate("/login", { replace: true });
  }
};

export default function Login() {
  const navigate = useNavigate();
  const mountedRef = useRef(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  const [loading, setLoading] = useState(false);
  const [serverStatus, setServerStatus] = useState("checking");
  const [serverAttempt, setServerAttempt] = useState(1);

  /*
   * serverStatus values:
   * checking = Render backend is starting/checking
   * ready = Backend is ready
   * error = Backend could not be reached
   */

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  const wakeServer = useCallback(async () => {
    if (mountedRef.current) {
      setServerStatus("checking");
      setServerAttempt(1);
    }

    for (let attempt = 1; attempt <= SERVER_CHECK_ATTEMPTS; attempt += 1) {
      if (!mountedRef.current) {
        return false;
      }

      setServerAttempt(attempt);

      try {
        const response = await axios.get("/health", {
          timeout: 15000,

          // Prevent browser or hosting cache from returning an old response
          params: {
            timestamp: Date.now(),
          },

          headers: {
            "Cache-Control": "no-cache",
            Pragma: "no-cache",
          },
        });

        if (response.status === 200 && response.data?.status === "ok") {
          if (mountedRef.current) {
            setServerStatus("ready");
          }

          return true;
        }
      } catch (error) {
        /*
         * Render cold start-এর সময় timeout/network error হওয়া স্বাভাবিক।
         * তাই সঙ্গে সঙ্গে error না দেখিয়ে আবার চেষ্টা করা হচ্ছে।
         */
        console.log(`Server wake-up attempt ${attempt} failed:`, error.message);
      }

      if (attempt < SERVER_CHECK_ATTEMPTS) {
        await delay(SERVER_CHECK_INTERVAL);
      }
    }

    if (mountedRef.current) {
      setServerStatus("error");
    }

    return false;
  }, []);

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("user");

      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);

        if (parsedUser?.role) {
          redirectByRole(navigate, parsedUser.role);
          return;
        }

        localStorage.removeItem("user");
      }
    } catch {
      localStorage.removeItem("user");
    }

    // Login page open হওয়ার সঙ্গে সঙ্গে Render backend wake করবে
    wakeServer();
  }, [navigate, wakeServer]);

  const login = async (event) => {
    event.preventDefault();

    if (serverStatus !== "ready") {
      toast.error("Server is still starting. Please wait.");
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      toast.error("Please enter email and password");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post("/auth/login", {
        email: normalizedEmail,
        password,
        rememberMe,
      });

      localStorage.setItem("user", JSON.stringify(response.data));

      toast.success("Login successful");

      redirectByRole(navigate, response.data.role);
    } catch (error) {
      const data = error.response?.data;

      if (data?.code === "EMAIL_NOT_VERIFIED") {
        toast.error(data.message || "Please verify your email address.", {
          action: {
            label: "Resend",

            onClick: () =>
              navigate(
                `/verify-email-sent?email=${encodeURIComponent(
                  data.email || normalizedEmail,
                )}`,
              ),
          },
        });
      } else if (error.code === "ECONNABORTED") {
        toast.error("The server took too long to respond. Please try again.");

        setServerStatus("checking");
        wakeServer();
      } else if (!error.response) {
        toast.error(
          "Could not connect to the server. Please check your internet connection.",
        );

        setServerStatus("error");
      } else {
        toast.error(data?.message || "Login failed");
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  const handleRetryConnection = async () => {
    const serverReady = await wakeServer();

    if (serverReady) {
      toast.success("Server is ready. You can login now.");
    } else {
      toast.error("Server is currently unavailable. Please try again.");
    }
  };

  const getLoginButtonText = () => {
    if (loading) {
      return "Logging in...";
    }

    if (serverStatus === "checking") {
      return "Starting server...";
    }

    if (serverStatus === "error") {
      return "Server unavailable";
    }

    return "Login";
  };

  return (
    <AuthPageShell
      title="Welcome Back"
      description="Login with your verified and approved account."
      footer={
        <>
          <span className="text-sm text-slate-600">
            Don't have an account?{" "}
          </span>

          <Link
            className="text-sm font-semibold text-blue-600 hover:text-blue-700"
            to="/register"
          >
            Register
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={login}>
        {/* Server connection status */}

        {serverStatus === "checking" && (
          <div
            className="
              rounded-lg
              border
              border-amber-200
              bg-amber-50
              px-4
              py-3
              text-sm
              text-amber-800
            "
          >
            <div className="flex items-center gap-3">
              <span
                className="
                  h-4
                  w-4
                  animate-spin
                  rounded-full
                  border-2
                  border-amber-600
                  border-t-transparent
                "
              />

              <div>
                <p className="font-semibold">Server is starting</p>

                <p className="mt-0.5 text-xs text-amber-700">
                  Please wait while we connect to the server. Attempt{" "}
                  {serverAttempt} of {SERVER_CHECK_ATTEMPTS}.
                </p>
              </div>
            </div>
          </div>
        )}

        {serverStatus === "ready" && (
          <div
            className="
              rounded-lg
              border
              border-green-200
              bg-green-50
              px-4
              py-3
              text-sm
              text-green-800
            "
          >
            <div className="flex items-center gap-2">
              <span
                className="
                  flex
                  h-5
                  w-5
                  items-center
                  justify-center
                  rounded-full
                  bg-green-600
                  text-xs
                  font-bold
                  text-white
                "
              >
                ✓
              </span>

              <p className="font-medium">Server is ready. You can login now.</p>
            </div>
          </div>
        )}

        {serverStatus === "error" && (
          <div
            className="
              rounded-lg
              border
              border-red-200
              bg-red-50
              px-4
              py-3
              text-sm
              text-red-800
            "
          >
            <p className="font-semibold">Could not connect to the server</p>

            <p className="mt-1 text-xs text-red-700">
              The server may still be starting or temporarily unavailable.
            </p>

            <button
              className="
                mt-3
                rounded-md
                bg-red-600
                px-3
                py-1.5
                text-xs
                font-semibold
                text-white
                transition
                hover:bg-red-700
              "
              onClick={handleRetryConnection}
              type="button"
            >
              Retry Connection
            </button>
          </div>
        )}

        {/* Email field */}

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Email Address
          </span>

          <input
            autoComplete="email"
            className="
              h-11
              w-full
              rounded-lg
              border
              border-slate-300
              px-3
              text-sm
              outline-none
              transition
              focus:border-blue-500
              focus:ring-4
              focus:ring-blue-100
              disabled:cursor-not-allowed
              disabled:bg-slate-100
            "
            disabled={loading}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email"
            required
            type="email"
            value={email}
          />
        </label>

        {/* Password field */}

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Password
          </span>

          <input
            autoComplete="current-password"
            className="
              h-11
              w-full
              rounded-lg
              border
              border-slate-300
              px-3
              text-sm
              outline-none
              transition
              focus:border-blue-500
              focus:ring-4
              focus:ring-blue-100
              disabled:cursor-not-allowed
              disabled:bg-slate-100
            "
            disabled={loading}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            required
            type="password"
            value={password}
          />
        </label>

        {/* Remember me and forgot password */}

        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-slate-600">
            <input
              checked={rememberMe}
              className="
                h-4
                w-4
                rounded
                border-slate-300
              "
              disabled={loading}
              onChange={(event) => setRememberMe(event.target.checked)}
              type="checkbox"
            />
            Remember me
          </label>

          <Link
            className="
              font-semibold
              text-blue-600
              hover:text-blue-700
            "
            to="/forgot-password"
          >
            Forgot password?
          </Link>
        </div>

        {/* Login button */}

        <button
          className="
            h-11
            w-full
            rounded-lg
            bg-blue-600
            text-sm
            font-semibold
            text-white
            transition
            hover:bg-blue-700
            disabled:cursor-not-allowed
            disabled:bg-slate-400
            disabled:opacity-70
          "
          disabled={
            loading || serverStatus === "checking" || serverStatus === "error"
          }
          type="submit"
        >
          {getLoginButtonText()}
        </button>
      </form>
    </AuthPageShell>
  );
}
