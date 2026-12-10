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

function obterFatorHorarioTeresina(horaDecimal) {
  // Curva contínua minuto a minuto com pico térmico diurno por volta das 14h30 (clima de Teresina)
  const minutosDoDia = horaDecimal * 60;
  const picoTermicoMinutos = 14.5 * 60; // 14:30
  const ondaDiaria = Math.cos(((minutosDoDia - picoTermicoMinutos) / 1440) * Math.PI * 2);
  // Varia suavemente entre ~0,86 (madrugada mais fresca) e ~1,14 (pico de calor à tarde)
  return 1.0 + ondaDiaria * 0.14;
}

function obterFatorTemperatura(temp) {
  // Referência de conforto térmico ~24 °C; acima disso, o esforço de refrigeração cresce
  if (temp <= 24) return 0.9;
  const deltaCalor = temp - 24;
  return 1 + deltaCalor * 0.04;
}

function atualizarPrevisao() {
  const horarioStr = inputHorario.value || "14:00";
  const [hh, mm] = horarioStr.split(":").map(Number);
  const horaDecimal = (Number.isNaN(hh) ? 14 : hh) + ((Number.isNaN(mm) ? 0 : mm) / 60);
  const periodo = obterPeriodo(horaDecimal);

  const dia = inputDia.value;
  const temp = Number(inputTemp.value) || 31;
  const salas = Math.max(1, Number(inputSalas.value) || 1);
  const equip = Math.max(1, Number(inputEquip.value) || 1);
  const tempo = Math.max(0.5, Number(inputTempo.value) || 1);

  // Atualiza rótulos e cards visuais
  labelHorario.textContent = horarioStr;
  labelTemp.textContent = `${temp}°C`;

  displayTemp.textContent = `${temp}°C`;
  displaySalas.textContent = salas;
  displayEquip.textContent = equip;
  displayTempo.textContent = `${tempo}h`;
  displayHorario.textContent = `${horarioStr} (${periodo.charAt(0).toUpperCase() + periodo.slice(1)})`;
  displayDia.textContent = diaLabels[dia];

  // Potência média calibrada para ambiente escolar com climatização/aparelhos (kW)
  const potenciaKw = equip * 0.85 + salas * 0.25;
  const fatorTemp = obterFatorTemperatura(temp);
  const fatorHorario = obterFatorHorarioTeresina(horaDecimal);
  const fatorDia = dia === "sabado" || dia === "domingo" ? 0.8 : 1.0;

  // kWh = Potência (kW) * Tempo (h) * fatores de carga térmica e ocupação
  const kwhEstimado = potenciaKw * tempo * fatorTemp * fatorHorario * fatorDia;
  const kwhFormatado = kwhEstimado.toFixed(2).replace(".", ",");

  predictedKwh.textContent = `${kwhFormatado} kWh`;

  // Classificação e recomendação prática
  statusPill.className = "status-pill";

  if (kwhEstimado < 40) {
    statusPill.classList.add("status-low");
    statusPill.textContent = "Consumo baixo";
    aiRecommendation.textContent =
      "Consumo dentro da faixa econômica para o cenário informado. Manter rotina e evitar desperdícios.";
  } else if (kwhEstimado <= 95) {
    statusPill.classList.add("status-moderate");
    statusPill.textContent = "Consumo moderado";
    aiRecommendation.textContent =
      "Carga moderada: manter portas/janelas fechadas com ar-condicionado e desligar aparelhos em salas vazias.";
  } else {
    statusPill.classList.add("status-high");
    statusPill.textContent = "Consumo elevado";
    aiRecommendation.textContent =
      "Pico de consumo estimado: revisar salas ociosas, ajustar temperatura de conforto e reduzir tempo de uso simultâneo.";
  }

  const perfilTermico =
    temp >= 35
     ? `temperatura ambiente elevada de ${temp}°C, aumentando a carga térmica e a demanda por refrigeração`
     : temp >= 28
        ? `temperatura quente (${temp}°C) com maior esforço térmico`
        : `temperatura mais amena (${temp}°C)`;

  aiExplanation.textContent = `Estimativa de ${kwhFormatado} kWh para ${salas} sala(s), ${equip} equipamento(s) por ${tempo}h às ${horarioStr} (${periodo}, ${diaLabels[dia]}), considerando ${perfilTermico} e curva horária minuto a minuto.`;
}

[inputHorario, inputDia, inputTemp, inputSalas, inputEquip, inputTempo].forEach((el) => {
  el.addEventListener("input", atualizarPrevisao);
  el.addEventListener("change", atualizarPrevisao);
});

atualizarPrevisao();
