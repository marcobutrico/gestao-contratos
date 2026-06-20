const currentUser = getCurrentUser();

if (currentUser) {
  window.location.replace("index.html");
}

const authTabs = document.querySelectorAll(".auth-tab");
const loginForm = document.querySelector("#loginForm");
const registerForm = document.querySelector("#registerForm");
const authFeedback = document.querySelector("#authFeedback");

function showAuthMessage(message, isSuccess = false) {
  authFeedback.textContent = message;
  authFeedback.classList.toggle("is-success", isSuccess);
}

function switchAuthView(viewName) {
  authTabs.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.authView === viewName);
  });

  loginForm.classList.toggle("is-active", viewName === "login");
  registerForm.classList.toggle("is-active", viewName === "register");
  showAuthMessage("");
}

authTabs.forEach((button) => {
  button.addEventListener("click", () => switchAuthView(button.dataset.authView));
});

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();

  try {
    const user = authenticateUser(
      document.querySelector("#loginUsername").value,
      document.querySelector("#loginPassword").value
    );

    if (!user) {
      showAuthMessage("Usuário ou senha inválidos.");
      return;
    }

    showAuthMessage("Redirecionando...", true);
    window.location.replace("index.html");
  } catch (error) {
    showAuthMessage(error.message || "Não foi possível entrar.");
  }
});

registerForm.addEventListener("submit", (event) => {
  event.preventDefault();

  try {
    createUser({
      name: document.querySelector("#registerName").value,
      username: document.querySelector("#registerUsername").value,
      password: document.querySelector("#registerPassword").value
    });

    showAuthMessage("Usuário criado com sucesso. Redirecionando...", true);
    window.location.replace("index.html");
  } catch (error) {
    showAuthMessage(error.message || "Não foi possível criar o usuário.");
  }
});

showAuthMessage("");