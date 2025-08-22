document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("registerForm");
  const nombreInput = document.getElementById("nombre");
  const apellidoInput = document.getElementById("apellido");
  const correoInput = document.getElementById("correo");
  const contrasenaInput = document.getElementById("contrasena");
  const confirmarContrasenaInput = document.getElementById("confirmarContrasena");
  const mensaje = document.getElementById("mensajeRegistro");
  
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
  
  // Crear medidor de fortaleza de contraseña
  const createPasswordStrengthMeter = () => {
    const parent = contrasenaInput.parentElement;
    
    // Contenedor del medidor
    const meterContainer = document.createElement("div");
    meterContainer.className = "mt-1";
    
    // Barra de progreso
    const meter = document.createElement("div");
    meter.className = "h-1 w-full bg-gray-200 rounded-full overflow-hidden";
    
    // Indicador de progreso
    const indicator = document.createElement("div");
    indicator.className = "h-full bg-gray-400 transition-all duration-300";
    indicator.style.width = "0%";
    
    // Texto de fortaleza
    const strengthText = document.createElement("p");
    strengthText.className = "text-xs text-gray-500 mt-1";
    strengthText.textContent = "Fortaleza: ";
    
    // Ensamblar componentes
    meter.appendChild(indicator);
    meterContainer.appendChild(meter);
    meterContainer.appendChild(strengthText);
    
    // Insertar después del input de contraseña
    parent.appendChild(meterContainer);
    
    return { indicator, strengthText };
  };
  
  // Aplicar iconos a todos los campos
  const nombreIcons = createValidationIcon(nombreInput);
  const apellidoIcons = createValidationIcon(apellidoInput);
  const correoIcons = createValidationIcon(correoInput);
  const contrasenaIcons = createValidationIcon(contrasenaInput);
  const confirmarContrasenaIcons = createValidationIcon(confirmarContrasenaInput);
  
  // Aplicar mensajes de error a todos los campos
  const nombreError = createErrorMessage(nombreInput);
  const apellidoError = createErrorMessage(apellidoInput);
  const correoError = createErrorMessage(correoInput);
  const contrasenaError = createErrorMessage(contrasenaInput);
  const confirmarContrasenaError = createErrorMessage(confirmarContrasenaInput);
  
  // Crear medidor de fortaleza de contraseña
  const passwordStrength = createPasswordStrengthMeter();
  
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
  
  // Función para validar que el nombre/apellido solo contenga letras y espacios
  const isValidName = (name) => {
    const nameRegex = /^[A-Za-zÀ-ÖØ-öø-ÿ\s]+$/;
    return nameRegex.test(name);
  };
  
  // Función para calcular fortaleza de contraseña
  const calculatePasswordStrength = (password) => {
    if (!password) return 0;
    
    let score = 0;
    
    // Longitud
    if (password.length >= 8) score += 25;
    else if (password.length >= 6) score += 10;
    
    // Mayúsculas
    if (/[A-Z]/.test(password)) score += 25;
    
    // Números
    if (/[0-9]/.test(password)) score += 25;
    
    // Caracteres especiales
    if (/[^A-Za-z0-9]/.test(password)) score += 25;
    
    return score;
  };
  
  // Función para actualizar el medidor de fortaleza
  const updatePasswordStrengthMeter = (password) => {
    const strength = calculatePasswordStrength(password);
    const { indicator, strengthText } = passwordStrength;
    
    // Actualizar ancho del indicador
    indicator.style.width = `${strength}%`;
    
    // Actualizar color según fortaleza
    if (strength < 25) {
      indicator.className = "h-full bg-red-500 transition-all duration-300";
      strengthText.textContent = "Fortaleza: Muy débil";
    } else if (strength < 50) {
      indicator.className = "h-full bg-orange-500 transition-all duration-300";
      strengthText.textContent = "Fortaleza: Débil";
    } else if (strength < 75) {
      indicator.className = "h-full bg-yellow-500 transition-all duration-300";
      strengthText.textContent = "Fortaleza: Media";
    } else {
      indicator.className = "h-full bg-green-500 transition-all duration-300";
      strengthText.textContent = "Fortaleza: Fuerte";
    }
    
    return strength >= 75; // Consideramos fuerte si tiene 75% o más
  };
  
  // Función para validar fortaleza de contraseña
  const isStrongPassword = (password) => {
    // Debe tener al menos 8 caracteres, 1 mayúscula y 1 número
    const hasMinLength = password.length >= 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    
    return hasMinLength && hasUpperCase && hasNumber;
  };
  
  // Validaciones en tiempo real
  
  // Nombre
  nombreInput.addEventListener("input", () => {
    const nombre = nombreInput.value.trim();
    const isValid = nombre && isValidName(nombre);
    const errorMessage = nombre && !isValidName(nombre) ? "Solo debe contener letras y espacios" : "";
    updateValidationUI(nombreInput, isValid, errorMessage);
  });
  
  // Apellido
  apellidoInput.addEventListener("input", () => {
    const apellido = apellidoInput.value.trim();
    const isValid = apellido && isValidName(apellido);
    const errorMessage = apellido && !isValidName(apellido) ? "Solo debe contener letras y espacios" : "";
    updateValidationUI(apellidoInput, isValid, errorMessage);
  });
  
  // Email
  correoInput.addEventListener("input", () => {
    const email = correoInput.value.trim();
    const isValid = email && isValidEmail(email);
    const errorMessage = email && !isValidEmail(email) ? "Formato de correo electrónico inválido" : "";
    updateValidationUI(correoInput, isValid, errorMessage);
  });
  
  // Contraseña
  contrasenaInput.addEventListener("input", () => {
    const password = contrasenaInput.value.trim();
    
    // Actualizar medidor de fortaleza
    updatePasswordStrengthMeter(password);
    
    // Validar contraseña
    const isValid = password && isStrongPassword(password);
    
    // Crear mensaje de error detallado
    let errorMessage = "";
    if (password && !isStrongPassword(password)) {
      errorMessage = "La contraseña debe tener:";
      if (password.length < 8) errorMessage += " al menos 8 caracteres,";
      if (!/[A-Z]/.test(password)) errorMessage += " al menos 1 mayúscula,";
      if (!/[0-9]/.test(password)) errorMessage += " al menos 1 número,";
      errorMessage = errorMessage.replace(/,$/, "");
    }
    
    updateValidationUI(contrasenaInput, isValid, errorMessage);
    
    // Verificar si coincide con confirmar contraseña
    if (confirmarContrasenaInput.value.trim()) {
      validarConfirmacionContrasena();
    }
  });
  
  // Confirmar contraseña
  const validarConfirmacionContrasena = () => {
    const password = contrasenaInput.value.trim();
    const confirmPassword = confirmarContrasenaInput.value.trim();
    const isValid = confirmPassword && password === confirmPassword;
    const errorMessage = confirmPassword && password !== confirmPassword ? "Las contraseñas no coinciden" : "";
    
    updateValidationUI(confirmarContrasenaInput, isValid, errorMessage);
  };
  
  confirmarContrasenaInput.addEventListener("input", validarConfirmacionContrasena);
  
  // Agregar animación de carga al botón de registro
  const addLoadingSpinner = () => {
    const submitButton = form.querySelector('button[type="submit"]');
    
    // Crear contenedor para el texto y el spinner
    const buttonContent = document.createElement("span");
    buttonContent.className = "relative inline-flex items-center justify-center w-full";
    
    // Texto del botón
    const buttonText = document.createElement("span");
    buttonText.textContent = submitButton.textContent;
    buttonText.className = "button-text";
    
    // Spinner
    const spinner = document.createElement("div");
    spinner.className = "hidden absolute inset-0 flex items-center justify-center spinner";
    spinner.innerHTML = `<svg class="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>`;
    
    // Limpiar y reconstruir el botón
    submitButton.textContent = "";
    buttonContent.appendChild(buttonText);
    buttonContent.appendChild(spinner);
    submitButton.appendChild(buttonContent);
    
    return {
      show: () => {
        spinner.classList.remove("hidden");
        buttonText.classList.add("opacity-0");
        submitButton.disabled = true;
      },
      hide: () => {
        spinner.classList.add("hidden");
        buttonText.classList.remove("opacity-0");
        submitButton.disabled = false;
      }
    };
  };
  
  const loadingSpinner = addLoadingSpinner();
  
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    
    const nombre = nombreInput.value.trim();
    const apellido = apellidoInput.value.trim();
    const correo = correoInput.value.trim();
    const contrasena = contrasenaInput.value.trim();
    const confirmarContrasena = confirmarContrasenaInput.value.trim();
    
    mensaje.textContent = "";
    mensaje.className = "";
    
    // Mostrar spinner
    loadingSpinner.show();
    
    // Validaciones antes de enviar
    if (!nombre) {
      mensaje.textContent = "❌ El nombre es obligatorio";
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      nombreInput.focus();
      loadingSpinner.hide();
      return;
    }
    
    if (!isValidName(nombre)) {
      mensaje.textContent = "❌ El nombre solo debe contener letras y espacios";
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      nombreInput.focus();
      loadingSpinner.hide();
      return;
    }
    
    if (!apellido) {
      mensaje.textContent = "❌ El apellido es obligatorio";
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      apellidoInput.focus();
      loadingSpinner.hide();
      return;
    }
    
    if (!isValidName(apellido)) {
      mensaje.textContent = "❌ El apellido solo debe contener letras y espacios";
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      apellidoInput.focus();
      loadingSpinner.hide();
      return;
    }
    
    if (!correo) {
      mensaje.textContent = "❌ El correo electrónico es obligatorio";
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      correoInput.focus();
      loadingSpinner.hide();
      return;
    }
    
    if (!isValidEmail(correo)) {
      mensaje.textContent = "❌ Formato de correo electrónico inválido";
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      correoInput.focus();
      loadingSpinner.hide();
      return;
    }
    
    if (!contrasena) {
      mensaje.textContent = "❌ La contraseña es obligatoria";
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      contrasenaInput.focus();
      loadingSpinner.hide();
      return;
    }
    
    if (!isStrongPassword(contrasena)) {
      // Crear mensaje detallado sobre los requisitos que faltan
      let errorMsg = "❌ La contraseña debe tener:";
      if (contrasena.length < 8) errorMsg += " al menos 8 caracteres,";
      if (!/[A-Z]/.test(contrasena)) errorMsg += " al menos 1 mayúscula,";
      if (!/[0-9]/.test(contrasena)) errorMsg += " al menos 1 número,";
      
      // Eliminar la última coma
      errorMsg = errorMsg.replace(/,$/, "");
      
      mensaje.textContent = errorMsg;
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      contrasenaInput.focus();
      loadingSpinner.hide();
      return;
    }
    
    if (!confirmarContrasena) {
      mensaje.textContent = "❌ Debes confirmar la contraseña";
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      confirmarContrasenaInput.focus();
      loadingSpinner.hide();
      return;
    }
    
    if (contrasena !== confirmarContrasena) {
      mensaje.textContent = "❌ Las contraseñas no coinciden";
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      confirmarContrasenaInput.focus();
      loadingSpinner.hide();
      return;
    }
    
    try {
      const res = await fetch(buildUrl('/auth/register'), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, apellido, correo, contrasena })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        mensaje.textContent = "✅ Registro creado correctamente. Iniciando sesión...";
        mensaje.className = "text-green-700 bg-green-100 p-2 rounded mt-2";
        
        // Auto-login después del registro exitoso
        try {
          const loginRes = await fetch(buildUrl('/auth/login'), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ correo, contrasena })
          });
          
          const loginData = await loginRes.json();
          
          if (loginRes.ok) {
            const rol = loginData.usuario.rol;
            localStorage.setItem("token", loginData.token);
            localStorage.setItem("usuario", JSON.stringify(loginData.usuario));
            localStorage.setItem("rol", rol);
            
            mensaje.textContent = "✅ Sesión iniciada correctamente. Redirigiendo...";
            
            setTimeout(() => {
              window.location.href = rol === "admin" ? "index.html" : "c_index.html";
            }, 1500);
          } else {
            // Si el auto-login falla, redirigir al login normal
            mensaje.textContent = "✅ Cuenta creada. Por favor inicie sesión.";
            setTimeout(() => {
              window.location.href = "login.html";
            }, 2000);
          }
        } catch (loginErr) {
          // Si hay un error en el auto-login, redirigir al login normal
          mensaje.textContent = "✅ Cuenta creada. Por favor inicie sesión.";
          setTimeout(() => {
            window.location.href = "login.html";
          }, 2000);
        }
      } else {
        mensaje.textContent = `❌ ${data.error || "Error al registrar"}`;
        mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
        loadingSpinner.hide();
      }
    } catch (err) {
      mensaje.textContent = "❌ Error al conectar con el servidor";
      mensaje.className = "text-red-700 bg-red-100 p-2 rounded mt-2";
      loadingSpinner.hide();
    }
  });
});