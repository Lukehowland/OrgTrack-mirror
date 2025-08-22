document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("loginForm");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const mensaje = document.getElementById("loginMensaje");
  
  // Crear contenedores para iconos de validación
  const createValidationIcon = (inputElement) => {
    const parent = inputElement.parentElement;
    
    // Crear contenedor para los iconos
    const iconContainer = document.createElement("div");
    iconContainer.className = "absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center";
    iconContainer.style.pointerEvents = "none";
    
    // Crear icono de éxito
    const successIcon = document.createElement("div");
    successIcon.innerHTML = `<svg class="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path></svg>`;
    successIcon.className = "hidden success-icon";
    
    // Crear icono de error
    const errorIcon = document.createElement("div");
    errorIcon.innerHTML = `<svg class="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"></path></svg>`;
    errorIcon.className = "hidden error-icon";
    
    // Añadir iconos al contenedor
    iconContainer.appendChild(successIcon);
    iconContainer.appendChild(errorIcon);
    
    // Hacer que el contenedor del input sea relativo para posicionar los iconos
    parent.style.position = "relative";
    
    // Añadir el contenedor de iconos después del input
    parent.appendChild(iconContainer);
    
    return { successIcon, errorIcon };
  };
  
  // Crear mensajes de error bajo cada campo
  const createErrorMessage = (inputElement) => {
    const parent = inputElement.parentElement;
    const errorMsg = document.createElement("p");
    errorMsg.className = "text-red-500 text-xs mt-1 hidden error-message";
    parent.appendChild(errorMsg);
    return errorMsg;
  };
  
  // Aplicar iconos a todos los campos
  const emailIcons = createValidationIcon(emailInput);
  const passwordIcons = createValidationIcon(passwordInput);
  
  // Aplicar mensajes de error a todos los campos
  const emailError = createErrorMessage(emailInput);
  const passwordError = createErrorMessage(passwordInput);
  
  // Función para actualizar la UI de validación
  const updateValidationUI = (input, isValid, errorMessage = "") => {
    const parent = input.parentElement;
    const successIcon = parent.querySelector(".success-icon");
    const errorIcon = parent.querySelector(".error-icon");
    const errorMsg = parent.querySelector(".error-message");
    
    if (input.value.trim() === "") {
      // Campo vacío
      input.classList.remove("border-red-500", "border-green-500", "border");
      successIcon.classList.add("hidden");
      errorIcon.classList.add("hidden");
      errorMsg.classList.add("hidden");
    } else if (isValid) {
      // Campo válido
      input.classList.remove("border-red-500");
      input.classList.add("border-green-500", "border");
      successIcon.classList.remove("hidden");
      errorIcon.classList.add("hidden");
      errorMsg.classList.add("hidden");
    } else {
      // Campo inválido
      input.classList.add("border-red-500");
      input.classList.remove("border-green-500", "border");
      successIcon.classList.add("hidden");
      errorIcon.classList.remove("hidden");
      
      // Mostrar mensaje de error si existe
      if (errorMessage) {
        errorMsg.textContent = errorMessage;
        errorMsg.classList.remove("hidden");
      } else {
        errorMsg.classList.add("hidden");
      }
    }
  };
  
  // Función para validar formato de email
  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };
  
  // Validación en tiempo real para email
  emailInput.addEventListener("input", () => {
    const email = emailInput.value.trim();
    const isValid = email && isValidEmail(email);
    const errorMessage = email && !isValidEmail(email) ? "Formato de correo electrónico inválido" : "";
    updateValidationUI(emailInput, isValid, errorMessage);
  });
  
  // Validación en tiempo real para contraseña
  passwordInput.addEventListener("input", () => {
    const password = passwordInput.value.trim();
    const isValid = password && password.length >= 6;
    const errorMessage = password && password.length < 6 ? "La contraseña debe tener al menos 6 caracteres" : "";
    updateValidationUI(passwordInput, isValid, errorMessage);
  });
  
  // Mejorar el spinner existente
  const loginButton = document.getElementById("loginButton");
  const loginSpinner = document.getElementById("loginSpinner");
  const loginButtonText = loginButton.querySelector("span");
  
  // Función para mostrar/ocultar el spinner con transición suave
  const toggleSpinner = (loading) => {
    if (loading) {
      loginSpinner.classList.remove("hidden");
      loginButtonText.classList.add("opacity-0");
      loginButton.disabled = true;
      loginButton.classList.add("bg-blue-600"); // Cambio sutil de color para indicar estado de carga
    } else {
      loginSpinner.classList.add("hidden");
      loginButtonText.classList.remove("opacity-0");
      loginButton.disabled = false;
      loginButton.classList.remove("bg-blue-600");
    }
  };
  
  // Añadir transiciones suaves a los inputs
  [emailInput, passwordInput].forEach(input => {
    input.classList.add("transition-all", "duration-200");
  });
  
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    
    const correo = emailInput.value.trim();
    const contrasena = passwordInput.value.trim();
    
    mensaje.textContent = "";
    mensaje.className = "";
    
    // Mostrar spinner
    toggleSpinner(true);
    
    // Validaciones antes de enviar
    if (!correo) {
      mensaje.textContent = "❌ El correo electrónico es obligatorio";
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      emailInput.focus();
      toggleSpinner(false);
      return;
    }
    
    if (!isValidEmail(correo)) {
      mensaje.textContent = "❌ Formato de correo electrónico inválido";
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      emailInput.focus();
      toggleSpinner(false);
      return;
    }
    
    if (!contrasena) {
      mensaje.textContent = "❌ La contraseña es obligatoria";
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      passwordInput.focus();
      toggleSpinner(false);
      return;
    }
    
    if (contrasena.length < 6) {
      mensaje.textContent = "❌ La contraseña debe tener al menos 6 caracteres";
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      passwordInput.focus();
      toggleSpinner(false);
      return;
    }
    
    try {
      const res = await fetch(buildUrl('/auth/login'), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correo, contrasena })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        const rol = data.usuario.rol;
        localStorage.setItem("token", data.token);
        localStorage.setItem("usuario", JSON.stringify(data.usuario));
        localStorage.setItem("rol", rol);
        
        // Verificar si existe el contenedor de animación
        const loginBox = document.getElementById("contenedor-login");
        const animacion = document.getElementById("orgtrack-reveal");
        
        if (loginBox && animacion) {
          // Si existe la animación, usarla (como en admin/login.js)
          loginBox.style.display = "none";
          animacion.classList.remove("hidden");
          
          setTimeout(() => {
            window.location.href = rol === "admin" ? "index.html" : "c_index.html";
          }, 4000);
        } else {
          // Si no existe la animación, mostrar mensaje y redirigir (como en cliente/c_login.js)
          mensaje.textContent = "✅ Inicio de sesión exitoso. Redirigiendo...";
          mensaje.className = "text-green-700 bg-green-100 p-2 rounded mt-2";
          
          setTimeout(() => {
            window.location.href = rol === "admin" ? "index.html" : "c_index.html";
          }, 1500);
        }
      } else {
        mensaje.textContent = `❌ ${data.error || "Credenciales incorrectas"}`;
        mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
        toggleSpinner(false);
      }
    } catch (err) {
      mensaje.textContent = "❌ Error al conectar con el servidor";
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      toggleSpinner(false);
    }
  });
});