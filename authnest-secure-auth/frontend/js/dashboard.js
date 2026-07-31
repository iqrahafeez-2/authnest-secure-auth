(function () {
  "use strict";

  var elements = {};

  document.addEventListener("DOMContentLoaded", function () {
    elements = {
      logoutButton: document.getElementById("logoutButton"),
      secondaryLogoutButton: document.getElementById("secondaryLogoutButton"),
      dashboardMessage: document.getElementById("dashboardMessage"),
      dashboardLoading: document.getElementById("dashboardLoading"),
      dashboardContent: document.getElementById("dashboardContent"),
      welcomeName: document.getElementById("welcomeName"),
      accountStatus: document.getElementById("accountStatus"),
      accountAge: document.getElementById("accountAge"),
      sessionMinutes: document.getElementById("sessionMinutes"),
      registeredUsers: document.getElementById("registeredUsers"),
      profileInitials: document.getElementById("profileInitials"),
      profileName: document.getElementById("profileName"),
      profileEmail: document.getElementById("profileEmail"),
      createdAt: document.getElementById("createdAt"),
      lastLogin: document.getElementById("lastLogin"),
      passwordStorage: document.getElementById("passwordStorage"),
      authenticationMethod: document.getElementById("authenticationMethod"),
      tokenStorage: document.getElementById("tokenStorage")
    };

    elements.logoutButton.addEventListener("click", logout);
    elements.secondaryLogoutButton.addEventListener("click", logout);

    loadDashboard();
  });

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

    if (response.status === 401) {
      window.location.replace("/?reason=login_required");
      throw new Error("Authentication required.");
    }

    if (!response.ok) {
      throw new Error(
        data && data.detail
          ? data.detail
          : "The backend returned HTTP status " + response.status + "."
      );
    }

    return data;
  }

  async function loadDashboard() {
    try {
      var minimumDelay = new Promise(function (resolve) {
        setTimeout(resolve, 700);
      });

      var results = await Promise.all([
        apiRequest("/api/dashboard", {
          method: "GET",
          headers: {
            Accept: "application/json"
          },
          cache: "no-store"
        }),
        minimumDelay
      ]);

      renderDashboard(results[0]);
    } catch (error) {
      if (error.message !== "Authentication required.") {
        showMessage(error.message, "error");
        elements.dashboardLoading.innerHTML =
          "<h2>Protected data could not be loaded</h2>" +
          "<p>Restart the backend and refresh this page.</p>";
      }
    }
  }

  function renderDashboard(data) {
    var user = data.user;
    var firstName = user.full_name.split(/\s+/)[0];

    elements.welcomeName.textContent = firstName;
    elements.accountStatus.textContent = data.account_status;
    elements.accountAge.textContent = data.summary.account_age_days;
    elements.sessionMinutes.textContent = data.summary.session_minutes;
    elements.registeredUsers.textContent = data.summary.registered_users;
    elements.profileInitials.textContent = getInitials(user.full_name);
    elements.profileName.textContent = user.full_name;
    elements.profileEmail.textContent = user.email;
    elements.createdAt.textContent = formatDateTime(user.created_at);
    elements.lastLogin.textContent = user.last_login_at
      ? formatDateTime(user.last_login_at)
      : "First login";
    elements.passwordStorage.textContent = data.security.password_storage;
    elements.authenticationMethod.textContent = data.security.authentication;
    elements.tokenStorage.textContent = data.security.token_storage;

    elements.dashboardLoading.classList.add("hidden");
    elements.dashboardContent.classList.remove("hidden");
  }

  async function logout() {
    setLogoutLoading(true);

    try {
      await apiRequest("/api/auth/logout", {
        method: "POST",
        headers: {
          Accept: "application/json"
        }
      });

      window.location.replace("/?reason=logged_out");
    } catch (error) {
      showMessage(error.message, "error");
      setLogoutLoading(false);
    }
  }

  function setLogoutLoading(loading) {
    elements.logoutButton.disabled = loading;
    elements.secondaryLogoutButton.disabled = loading;
    elements.logoutButton.textContent = loading ? "Logging out..." : "Logout";
    elements.secondaryLogoutButton.textContent = loading
      ? "Clearing session..."
      : "Test logout";
  }

  function showMessage(message, type) {
    elements.dashboardMessage.textContent = message;
    elements.dashboardMessage.className =
      "form-message is-visible " +
      (type === "success" ? "is-success" : "is-error");
  }

  function getInitials(name) {
    return String(name || "AN")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(function (part) {
        return part.charAt(0).toUpperCase();
      })
      .join("");
  }

  function formatDateTime(value) {
    var date = new Date(value);
    return new Intl.DateTimeFormat("en", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    }).format(date);
  }
})();
