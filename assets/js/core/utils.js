function initReveals() {
    const els = document.querySelectorAll(".reveal");
  
    if (!("IntersectionObserver" in window)) {
      els.forEach(el => el.classList.add("show"));
      return;
    }
  
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add("show");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.15 });
  
    els.forEach(el => io.observe(el));
  }
  
 
  // Chatbot Logic

  let step = 0;
let lead = { name: "", phone: "" };

function toggleChatbot() {
  document.getElementById("chatbotBox").classList.toggle("hidden");
}

function addMessage(text, type) {
  const msg = document.createElement("div");
  msg.className = `msg ${type}`;
  msg.innerText = text;
  document.getElementById("chatMessages").appendChild(msg);
}

function showTyping() {
  const typing = document.createElement("div");
  typing.className = "msg bot typing";
  typing.id = "typing";
  typing.innerHTML = "<span></span><span></span><span></span>";
  document.getElementById("chatMessages").appendChild(typing);
}

function removeTyping() {
  const t = document.getElementById("typing");
  if (t) t.remove();
}

function sendMessage() {
  const input = document.getElementById("userInput");
  const text = input.value.trim();
  if (!text) return;

  addMessage(text, "user");
  input.value = "";

  showTyping();

  setTimeout(() => {
    removeTyping();
    botReply(text);
  }, 1000);
}

function botReply(text) {

  // STEP 1: Ask Name
  if (step === 0) {
    addMessage("Hi 👋 Welcome to RDS Group! What's your name?", "bot");
    step = 1;
    return;
  }

  // STEP 2: Save Name
  if (step === 1) {
    lead.name = text;
    addMessage(`Nice to meet you ${text}! 📱 Your phone number?`, "bot");
    step = 2;
    return;
  }

  // STEP 3: Save Phone
  if (step === 2) {
    lead.phone = text;

    addMessage("Thanks! How can we help you today?\n\n1. Website\n2. Mobile App\n3. Digital Marketing\n4. Software\n5. Social Media Management", "bot");
    step = 3;
    return;
  }

  // STEP 4: Business Logic
  if (step === 3) {

    let reply = "";

    if (text.includes("1") || text.toLowerCase().includes("website")) {
      reply = "We build modern websites 🚀";
    } else if (text.includes("2")) {
      reply = "We develop mobile apps 📱";
    } else {
      reply = "We help grow your business 📈";
    }

    addMessage(reply, "bot");

    // WhatsApp Redirect
    const msg = `Hi, I'm ${lead.name} (${lead.phone}). I need help with ${text}`;
    const waUrl = `https://wa.me/917376200473?text=${encodeURIComponent(msg)}`;

    setTimeout(() => {
      window.open(waUrl, "_blank");
    }, 1500);

    step = 4;
  }
}