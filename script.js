const inputHorario = document.getElementById("input-horario");
const inputDia = document.getElementById("input-dia");
const inputTemp = document.getElementById("input-temp");
const inputSalas = document.getElementById("input-salas");
const inputEquip = document.getElementById("input-equip");
const inputTempo = document.getElementById("input-tempo");

const labelTemp = document.getElementById("label-temp");

const displayTemp = document.getElementById("display-temp");
const displaySalas = document.getElementById("display-salas");
const displayEquip = document.getElementById("display-equip");
const displayTempo = document.getElementById("display-tempo");
const displayHorario = document.getElementById("display-horario");
const displayDia = document.getElementById("display-dia");

const predictedKwh = document.getElementById("predicted-kwh");
const statusPill = document.getElementById("status-pill");
const aiRecommendation = document.getElementById("ai-recommendation");
const aiExplanation = document.getElementById("ai-explanation");

const horarioLabels = {
  manha: "08:00 (Manhã)",
  tarde: "14:00 (Tarde)",
  noite: "19:00 (Noite)"
};

const diaLabels = {
  segunda: "Segunda-feira",
  terca: "Terça-feira",
  quarta: "Quarta-feira",
  quinta: "Quinta-feira",
  sexta: "Sexta-feira",
  sabado: "Sábado",
  domingo: "Domingo"
};

function atualizarPrevisao() {
  const horario = inputHorario.value;
  const dia = inputDia.value;
  const temp = Number(inputTemp.value) || 25;
  const salas = Math.max(1, Number(inputSalas.value) || 1);
  const equip = Math.max(1, Number(inputEquip.value) || 1);
  const tempo = Math.max(0.5, Number(inputTempo.value) || 1);

  // Atualiza os displays visuais
  labelTemp.textContent = `${temp}°C`;
  displayTemp.textContent = `${temp}°C`;
  displaySalas.textContent = salas;
  displayEquip.textContent = equip;
  displayTempo.textContent = `${tempo}h`;
  displayHorario.textContent = horarioLabels[horario];
  displayDia.textContent = diaLabels[dia];

  // Cálculo simulado coerente para demonstração escolar:
  // Base por equipamento (~0.55 kW médios entre climatização, luz e eletrônicos) + carga por sala
  const potenciaBaseKw = equip * 0.55 + salas * 0.35;

  // Fator de temperatura (acima de 24°C, climatização exige mais energia)
  const fatorTemp = temp > 24 ? 1 + (temp - 24) * 0.035 : 0.92;

  // Fator de horário (tarde tem maior carga térmica; noite inclui iluminação)
  const fatoresHorario = {
    manha: 1.0,
    tarde: 1.15,
    noite: 1.05
  };

  // Fator de dia da semana (fim de semana tende a ter menor ocupação geral)
  const fatorDia = dia === "sabado" || dia === "domingo" ? 0.85 : 1.0;

  const kwhEstimado = potenciaBaseKw * tempo * fatorTemp * fatoresHorario[horario] * fatorDia;
  const kwhFormatado = kwhEstimado.toFixed(1).replace(".", ",");

  predictedKwh.textContent = `${kwhFormatado} kWh`;

  // Classificação e recomendação da IA
  statusPill.className = "status-pill";

  if (kwhEstimado < 35) {
    statusPill.classList.add("status-low");
    statusPill.textContent = "Consumo baixo";
    aiRecommendation.textContent =
      "Consumo dentro da faixa econômica. Manter monitoramento padrão dos ambientes.";
  } else if (kwhEstimado <= 80) {
    statusPill.classList.add("status-moderate");
    statusPill.textContent = "Consumo moderado";
    aiRecommendation.textContent =
      "Atenção ao uso contínuo: manter aparelhos em temperatura adequada e desligar em salas vazias.";
  } else {
    statusPill.classList.add("status-high");
    statusPill.textContent = "Consumo elevado";
    aiRecommendation.textContent =
      "Alerta de pico previsto: reduzir tempo de operação simultânea ou revisar salas sem ocupação.";
  }

  const impactoCalor =
    temp >= 30
      ? `temperatura elevada (${temp}°C) elevando a carga térmica`
      : `temperatura amena (${temp}°C)`;

  aiExplanation.textContent = `Previsão baseada em ${salas} sala(s), ${equip} equipamento(s) por ${tempo}h no período da ${horario === "manha" ? "manhã" : horario === "tarde" ? "tarde" : "noite"} (${diaLabels[dia]}), considerando ${impactoCalor}.`;
}

[inputHorario, inputDia, inputTemp, inputSalas, inputEquip, inputTempo].forEach((el) => {
  el.addEventListener("input", atualizarPrevisao);
  el.addEventListener("change", atualizarPrevisao);
});

atualizarPrevisao();
