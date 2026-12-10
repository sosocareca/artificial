const inputHorario = document.getElementById("input-horario");
const inputDia = document.getElementById("input-dia");
const inputTemp = document.getElementById("input-temp");
const inputSalas = document.getElementById("input-salas");
const inputEquip = document.getElementById("input-equip");
const inputTempo = document.getElementById("input-tempo");

const labelHorario = document.getElementById("label-horario");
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

const diaLabels = {
  segunda: "Segunda-feira",
  terca: "Terça-feira",
  quarta: "Quarta-feira",
  quinta: "Quinta-feira",
  sexta: "Sexta-feira",
  sabado: "Sábado",
  domingo: "Domingo"
};

function obterPeriodo(horaDecimal) {
  if (horaDecimal < 6) return "madrugada";
  if (horaDecimal < 12) return "manhã";
  if (horaDecimal < 18) return "tarde";
  return "noite";
}

function obterFatorHorario(horaDecimal) {
  // Pico de calor e uso no início/meio da tarde (13h às 16h30)
  if (horaDecimal >= 13 && horaDecimal <= 16.5) return 1.15;
  // Horário comercial/escolar diurno e início da noite
  if ((horaDecimal >= 7 && horaDecimal < 13) || (horaDecimal > 16.5 && horaDecimal <= 21.5)) {
    return 1.05;
  }
  // Madrugada / horários fora do expediente normal
  return 0.88;
}

function atualizarPrevisao() {
  const horarioStr = inputHorario.value || "14:00";
  const [hh, mm] = horarioStr.split(":").map(Number);
  const horaDecimal = (Number.isNaN(hh) ? 14 : hh) + ((Number.isNaN(mm) ? 0 : mm) / 60);
  const periodo = obterPeriodo(horaDecimal);

  const dia = inputDia.value;
  const temp = Number(inputTemp.value) || 25;
  const salas = Math.max(1, Number(inputSalas.value) || 1);
  const equip = Math.max(1, Number(inputEquip.value) || 1);
  const tempo = Math.max(0.5, Number(inputTempo.value) || 1);

  // Atualiza os rótulos e displays visuais
  labelHorario.textContent = horarioStr;
  labelTemp.textContent = `${temp}°C`;

  displayTemp.textContent = `${temp}°C`;
  displaySalas.textContent = salas;
  displayEquip.textContent = equip;
  displayTempo.textContent = `${tempo}h`;
  displayHorario.textContent = `${horarioStr} (${periodo.charAt(0).toUpperCase() + periodo.slice(1)})`;
  displayDia.textContent = diaLabels[dia];

  // Cálculo simulado coerente para demonstração escolar
  const potenciaBaseKw = equip * 0.55 + salas * 0.35;
  const fatorTemp = temp > 24 ? 1 + (temp - 24) * 0.035 : 0.92;
  const fatorHorario = obterFatorHorario(horaDecimal);
  const fatorDia = dia === "sabado" || dia === "domingo" ? 0.85 : 1.0;

  const kwhEstimado = potenciaBaseKw * tempo * fatorTemp * fatorHorario * fatorDia;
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

  aiExplanation.textContent = `Previsão baseada em ${salas} sala(s), ${equip} equipamento(s) por ${tempo}h às ${horarioStr} (${periodo}, ${diaLabels[dia]}), considerando ${impactoCalor}.`;
}

[inputHorario, inputDia, inputTemp, inputSalas, inputEquip, inputTempo].forEach((el) => {
  el.addEventListener("input", atualizarPrevisao);
  el.addEventListener("change", atualizarPrevisao);
});

atualizarPrevisao();
