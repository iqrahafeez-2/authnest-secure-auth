(function () {
  "use strict";

  var elements = {};

  document.addEventListener("DOMContentLoaded", function () {
    elements = {
      backendStatus: document.getElementById("backendStatus"),
      cardTitle: document.getElementById("cardTitle"),
      loginTab: document.getElementById("loginTab"),
      signupTab: document.getElementById("signupTab"),
      loginPanel: document.getElementById("loginPanel"),
      signupPanel: document.getElementById("signupPanel"),
      formMessage: document.getElementById("formMessage"),
      loginForm: document.getElementById("loginForm"),
      loginEmail: document.getElementById("loginEmail"),
      loginPassword: document.getElementById("loginPassword"),
      loginEmailError: document.getElementById("loginEmailError"),
      loginPasswordError: document.getElementById("loginPasswordError"),
      loginButton: document.getElementById("loginButton"),
      signupForm: document.getElementById("signupForm"),
      signupName: document.getElementById("signupName"),
      signupEmail: document.getElementById("signupEmail"),
      signupPassword: document.getElementById("signupPassword"),
      confirmPassword: document.getElementById("confirmPassword"),
      termsInput: document.getElementById("termsInput"),
      signupNameError: document.getElementById("signupNameError"),
      signupEmailError: document.getElementById("signupEmailError"),
      signupPasswordError: document.getElementById("signupPasswordError"),
      confirmPasswordError: document.getElementById("confirmPasswordError"),
      termsError: document.getElementById("termsError"),
      signupButton: document.getElementById("signupButton"),
      passwordRules: document.getElementById("passwordRules")
    };

    bindEvents();
    checkBackend();
    handleReasonMessage();
  });

  function bindEvents() {
    elements.loginTab.addEventListener("click", function () {
      openTab("login");
    });

    elements.signupTab.addEventListener("click", function () {
      openTab("signup");
    });

    document.querySelectorAll("[data-open-tab]").forEach(function (button) {
      button.addEventListener("click", function () {
        openTab(button.dataset.openTab);
      });
    });

    document
      .querySelectorAll("[data-toggle-password]")
      .forEach(function (button) {
        button.addEventListener("click", function () {
          togglePassword(button);
        });
      });

    elements.signupPassword.addEventListener("input", updatePasswordRules);
    elements.loginForm.addEventListener("submit", handleLogin);
    elements.signupForm.addEventListener("submit", handleSignup);
  }

  async function apiRequest(url, options) {
    var response;

    try {
      response = await fetch(url, Object.assign({
        credentials: "same-origin"
      }, options || {}));
    } catch (error) {
      throw new Error(
        "Could not reach the backend. Confirm that python run.py is running."
      );
    }

    var data = null;
    var contentType = response.headers.get("content-type") || "";

    if (contentType.indexOf("application/json") !== -1) {
      data = await response.json();
    }

    if (!response.ok) {
      var message =
        data && data.detail
          ? formatApiError(data.detail)
          : "The backend returned HTTP status " + response.status + ".";
      throw new Error(message);
    }

    return data;
  }

  function formatApiError(detail) {
    if (typeof detail === "string") {
      return detail;
    }

    if (Array.isArray(detail)) {
      return detail
        .map(function (item) {
          return item.msg || "Invalid form value.";
        })
        .join(" ");
    }

    return "The backend rejected the request.";
  }

  async function checkBackend() {
    try {
      await apiRequest("/api/health");
      elements.backendStatus.className = "backend-status is-online";
      elements.backendStatus.innerHTML =
        '<span class="status-dot"></span>Backend connected';
    } catch (error) {
      elements.backendStatus.className = "backend-status is-offline";
      elements.backendStatus.innerHTML =
        '<span class="status-dot"></span>Backend unavailable';
    }
  }

  function handleReasonMessage() {
    var params = new URLSearchParams(window.location.search);
    var reason = params.get("reason");

    if (reason === "login_required") {
      showMessage(
        "You must log in before opening the protected dashboard.",
        "error"
      );
    }

    if (reason === "logged_out") {
      showMessage(
        "You have been logged out. The protected dashboard is now blocked.",
        "success"
      );
    }
  }

  function openTab(tabName) {
    var loginOpen = tabName === "login";

    elements.loginTab.classList.toggle("is-active", loginOpen);
    elements.signupTab.classList.toggle("is-active", !loginOpen);
    elements.loginTab.setAttribute("aria-selected", String(loginOpen));
    elements.signupTab.setAttribute("aria-selected", String(!loginOpen));
    elements.loginPanel.classList.toggle("hidden", !loginOpen);
    elements.signupPanel.classList.toggle("hidden", loginOpen);
    elements.cardTitle.textContent = loginOpen
      ? "Welcome back"
      : "Create your account";

    clearMessage();
    clearErrors();
  }

  function togglePassword(button) {
    var input = document.getElementById(button.dataset.togglePassword);
    var isPassword = input.type === "password";

    input.type = isPassword ? "text" : "password";
    button.textContent = isPassword ? "Hide" : "Show";
    button.setAttribute(
      "aria-label",
      (isPassword ? "Hide " : "Show ") + "password"
    );
  }

  function passwordChecks(password) {
    return {
      length: password.length >= 8,
      lowercase: /[a-z]/.test(password),
      uppercase: /[A-Z]/.test(password),
      number: /[0-9]/.test(password)
    };
  }

  function updatePasswordRules() {
    var checks = passwordChecks(elements.signupPassword.value);

    Object.keys(checks).forEach(function (rule) {
      var ruleElement = elements.passwordRules.querySelector(
        "[data-rule='" + rule + "']"
      );
      ruleElement.classList.toggle("is-valid", checks[rule]);
    });
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function validateLogin() {
    clearErrors();
    var valid = true;
    var email = elements.loginEmail.value.trim();

    if (!email) {
      elements.loginEmailError.textContent = "Email address is required.";
      valid = false;
    } else if (!isValidEmail(email)) {
      elements.loginEmailError.textContent = "Enter a valid email address.";
      valid = false;
    }

    if (!elements.loginPassword.value) {
      elements.loginPasswordError.textContent = "Password is required.";
      valid = false;
    }

    return valid;
  }

  function validateSignup() {
    clearErrors();
    var valid = true;
    var name = elements.signupName.value.trim();
    var email = elements.signupEmail.value.trim();
    var password = elements.signupPassword.value;
    var checks = passwordChecks(password);

    if (name.length < 2) {
      elements.signupNameError.textContent =
        "Full name must contain at least 2 characters.";
      valid = false;
    }

    if (!email) {
      elements.signupEmailError.textContent = "Email address is required.";
      valid = false;
    } else if (!isValidEmail(email)) {
      elements.signupEmailError.textContent = "Enter a valid email address.";
      valid = false;
    }

    if (!Object.values(checks).every(Boolean)) {
      elements.signupPasswordError.textContent =
        "Password must satisfy every rule shown above.";
      valid = false;
    }

    if (!elements.confirmPassword.value) {
      elements.confirmPasswordError.textContent =
        "Confirm your password.";
      valid = false;
    } else if (elements.confirmPassword.value !== password) {
      elements.confirmPasswordError.textContent =
        "The two passwords do not match.";
      valid = false;
    }

    if (!elements.termsInput.checked) {
      elements.termsError.textContent =
        "Please confirm the internship demo notice.";
      valid = false;
    }

    return valid;
  }

  async function handleSignup(event) {
    event.preventDefault();

    if (!validateSignup()) {
      showMessage("Please correct the highlighted signup fields.", "error");
      return;
    }

    setButtonLoading(
      elements.signupButton,
      true,
      "Creating account...",
      "Create secure account"
    );

    try {
      var result = await apiRequest("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          full_name: elements.signupName.value.trim(),
          email: elements.signupEmail.value.trim(),
          password: elements.signupPassword.value
        })
      });

      var registeredEmail = elements.signupEmail.value.trim();
      elements.signupForm.reset();
      updatePasswordRules();
      openTab("login");
      elements.loginEmail.value = registeredEmail;
      showMessage(result.message, "success");
      elements.loginPassword.focus();
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setButtonLoading(
        elements.signupButton,
        false,
        "Creating account...",
        "Create secure account"
      );
    }
  }

  async function handleLogin(event) {
    event.preventDefault();

    if (!validateLogin()) {
      showMessage("Please enter valid login details.", "error");
      return;
    }

    setButtonLoading(
      elements.loginButton,
      true,
      "Verifying account...",
      "Login securely"
    );

    try {
      await apiRequest("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          email: elements.loginEmail.value.trim(),
          password: elements.loginPassword.value
        })
      });

      showMessage("Login successful. Opening protected dashboard...", "success");

      window.setTimeout(function () {
        window.location.assign("/dashboard");
      }, 550);
    } catch (error) {
      showMessage(error.message, "error");
      setButtonLoading(
        elements.loginButton,
        false,
        "Verifying account...",
        "Login securely"
      );
    }
  }

  function setButtonLoading(button, loading, loadingText, normalText) {
    button.disabled = loading;
    button.textContent = loading ? loadingText : normalText;
  }

  function clearErrors() {
    document.querySelectorAll(".field-error").forEach(function (element) {
      element.textContent = "";
    });
  }

  function showMessage(message, type) {
    elements.formMessage.textContent = message;
    elements.formMessage.className =
      "form-message is-visible " +
      (type === "success" ? "is-success" : "is-error");
  }

  function clearMessage() {
    elements.formMessage.textContent = "";
    elements.formMessage.className = "form-message";
  }
})();
