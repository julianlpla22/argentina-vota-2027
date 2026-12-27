import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';

interface DolarItem {
  casa: string;
  nombre: string;
  compra: number;
  venta: number;
  fechaActualizacion: string;
}

interface CriptoData {
  bitcoin?: { usd: number; usd_24h_change?: number };
  ethereum?: { usd: number; usd_24h_change?: number };
  solana?: { usd: number; usd_24h_change?: number };
  tether?: { usd: number };
}

interface ClimaData {
  temp: number;
  viento: number;
  codigo: number;
  humedad: number;
}

const CIUDADES = [
  { id: 'laplata', nombre: 'La Plata', lat: -34.9214, lon: -57.9544 },
  { id: 'caba', nombre: 'Buenos Aires', lat: -34.6037, lon: -58.3816 },
  { id: 'mdq', nombre: 'Mar del Plata', lat: -38.0055, lon: -57.5426 },
  { id: 'cordoba', nombre: 'Córdoba', lat: -31.4201, lon: -64.1888 },
  { id: 'rosario', nombre: 'Rosario', lat: -32.9442, lon: -60.6505 },
  { id: 'mendoza', nombre: 'Mendoza', lat: -32.8895, lon: -68.8458 },
];

const MAREAS_REFERENCIA = [
  { puerto: 'Puerto La Plata', prox: 'Pleamar 06:30 (1.30m) · Bajamar 13:30 (0.70m)' },
  { puerto: 'Puerto Buenos Aires', prox: 'Pleamar 08:30 (1.50m) · Bajamar 15:30 (0.70m)' },
  { puerto: 'San Fernando', prox: 'Pleamar 09:30 (1.60m) · Bajamar 16:30 (0.80m)' },
];

function descripcionClima(codigo: number) {
  if (codigo === 0) return 'Despejado';
  if (codigo <= 3) return 'Parcialmente nublado';
  if (codigo <= 48) return 'Neblina';
  if (codigo <= 67) return 'Lluvias';
  if (codigo <= 77) return 'Nieve';
  if (codigo <= 82) return 'Chaparrones';
  return 'Tormenta';
}

export default function App() {
  // Estados de la barra superior
  const [dolares, setDolares] = useState<DolarItem[]>([]);
  const [criptos, setCriptos] = useState<CriptoData>({});
  const [ciudadIdx, setCiudadIdx] = useState(0);
  const [clima, setClima] = useState<ClimaData | null>(null);
  const [puertoIdx, setPuertoIdx] = useState(0);
  const [ultimaAct, setUltimaAct] = useState('');

  // Estados de la encuesta
  const [opcion, setOpcion] = useState('a');
  const [telefono, setTelefono] = useState('');
  const [estadoVoto, setEstadoVoto] = useState('');
  const [cargandoVoto, setCargandoVoto] = useState(false);

  const cargarDatosEnVivo = async () => {
    try {
      const [resDolar, resCripto] = await Promise.all([
        fetch('https://dolarapi.com/v1/dolares'),
        fetch(
          'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,tether&vs_currencies=usd&include_24hr_change=true'
        ),
      ]);
      if (resDolar.ok) {
        const dataDolar: DolarItem[] = await resDolar.json();
        const filtro = dataDolar.filter((d) =>
          ['oficial', 'blue', 'bolsa', 'contadoconliqui', 'tarjeta', 'cripto'].includes(d.casa)
        );
        setDolares(filtro);
      }
      if (resCripto.ok) {
        setCriptos(await resCripto.json());
      }
      setUltimaAct(
        new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
      );
    } catch {
      // Silencioso si falla una recarga momentánea
    }
  };

  const cargarClima = async (idx: number) => {
    const c = CIUDADES[idx];
    try {
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}¤t=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=America/Argentina/Buenos_Aires`
      );
      if (res.ok) {
        const json = await res.json();
        setClima({
          temp: Math.round(json.current.temperature_2m),
          humedad: json.current.relative_humidity_2m,
          viento: Math.round(json.current.wind_speed_10m),
          codigo: json.current.weather_code,
        });
      }
    } catch {
      // Silencioso
    }
  };

  useEffect(() => {
    cargarDatosEnVivo();
    const intervalo = setInterval(cargarDatosEnVivo, 60000); // actualiza cada 60 seg
    return () => clearInterval(intervalo);
  }, []);

  useEffect(() => {
    cargarClima(ciudadIdx);
  }, [ciudadIdx]);

  const votar = async () => {
    if (!telefono.trim()) {
      setEstadoVoto('Ingresá un número de teléfono para validar tu participación.');
      return;
    }
    setCargandoVoto(true);
    setEstadoVoto('Registrando voto...');
    const { data, error } = await supabase.rpc('registrar_voto_anonimo', {
      p_telefono_hash: telefono.trim(),
      p_opcion: opcion,
    });
    setCargandoVoto(false);
    if (error) return setEstadoVoto('Error: ' + error.message);
    setEstadoVoto(data?.mensaje || 'Voto registrado correctamente.');
  };

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', background: '#0b1220', color: '#f1f5f9', minHeight: '100vh' }}>
      {/* BARRA SUPERIOR EN VIVO: DÓLAR, CRIPTO, CLIMA Y MAREAS */}
      <header style={{ background: '#0f172a', borderBottom: '1px solid #1e293b', padding: '12px 16px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Fila 1: Dólar */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <span style={{ background: '#2563eb', color: '#fff', fontWeight: 700, fontSize: 12, padding: '4px 8px', borderRadius: 6 }}>
              DÓLAR EN VIVO {ultimaAct && `· ${ultimaAct}`}
            </span>
            {dolares.length === 0 && <span style={{ fontSize: 13, color: '#94a3b8' }}>Cargando cotizaciones...</span>}
            {dolares.map((d) => (
              <div
                key={d.casa}
                style={{
                  background: '#1e293b',
                  padding: '4px 10px',
                  borderRadius: 6,
                  fontSize: 13,
                  border: '1px solid #334155',
                }}
              >
                <strong style={{ color: '#facc15' }}>{d.nombre}:</strong>{' '}
                <span>C ${d.compra} / V ${d.venta}</span>
              </div>
            ))}
          </div>

          {/* Fila 2: Cripto + Clima + Mareas */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, fontSize: 13 }}>
            {/* Criptos */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <span style={{ background: '#16a34a', color: '#fff', fontWeight: 700, fontSize: 11, padding: '3px 7px', borderRadius: 6 }}>
                CRIPTO USD
              </span>
              {criptos.bitcoin && (
                <span><strong>BTC</strong> ${criptos.bitcoin.usd.toLocaleString('en-US')}</span>
              )}
              {criptos.ethereum && (
                <span><strong>ETH</strong> ${criptos.ethereum.usd.toLocaleString('en-US')}</span>
              )}
              {criptos.solana && (
                <span><strong>SOL</strong> ${criptos.solana.usd.toLocaleString('en-US')}</span>
              )}
              {criptos.tether && (
                <span><strong>USDT</strong> ${criptos.tether.usd.toFixed(2)}</span>
              )}
            </div>

            {/* Separador */}
            <span style={{ color: '#334155' }}>|</span>

            {/* Clima */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <select
                value={ciudadIdx}
                onChange={(e) => setCiudadIdx(Number(e.target.value))}
                style={{ background: '#1e293b', color: '#f8fafc', border: '1px solid #334155', borderRadius: 6, padding: '3px 6px', fontSize: 12 }}
              >
                {CIUDADES.map((c, i) => (
                  <option key={c.id} value={i}>{c.nombre}</option>
                ))}
              </select>
              {clima ? (
                <span>
                  <strong style={{ color: '#38bdf8' }}>{clima.temp}°C</strong> · {descripcionClima(clima.codigo)} · Hum {clima.humedad}% · Viento {clima.viento} km/h
                </span>
              ) : (
                <span style={{ color: '#94a3b8' }}>Cargando clima...</span>
              )}
            </div>

            {/* Separador */}
            <span style={{ color: '#334155' }}>|</span>

            {/* Mareas */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <select
                value={puertoIdx}
                onChange={(e) => setPuertoIdx(Number(e.target.value))}
                style={{ background: '#1e293b', color: '#f8fafc', border: '1px solid #334155', borderRadius: 6, padding: '3px 6px', fontSize: 12 }}
              >
                {MAREAS_REFERENCIA.map((m, i) => (
                  <option key={m.puerto} value={i}>{m.puerto}</option>
                ))}
              </select>
              <span style={{ color: '#cbd5e1' }}>{MAREAS_REFERENCIA[puertoIdx].prox}</span>
              <a
                href="https://www.hidro.gov.ar/oceanografia/tmareas/form_tmareas.asp"
                target="_blank"
                rel="noreferrer"
                style={{ color: '#38bdf8', textDecoration: 'underline', fontSize: 12 }}
              >
                SHN
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main style={{ maxWidth: 960, margin: '0 auto', padding: '32px 16px' }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <h1 style={{ fontSize: 36, margin: 0, fontWeight: 900, letterSpacing: -0.5 }}>
            Argentina <span style={{ color: '#facc15' }}>Vota 2027</span>
          </h1>
          <p style={{ color: '#94a3b8', marginTop: 8 }}>
            Encuesta ciudadana anónima · Datos en vivo y resultados transparentes
          </p>
        </div>

        {/* Tarjeta de votación */}
        <section
          style={{
            background: '#111827',
            border: '1px solid #1e293b',
            borderRadius: 14,
            padding: 24,
            maxWidth: 460,
            margin: '0 auto',
          }}
        >
          <h2 style={{ marginTop: 0, fontSize: 20 }}>Emití tu voto anónimo</h2>

          <label style={{ display: 'block', fontSize: 13, color: '#94a3b8', marginBottom: 6 }}>
            Elegí una opción
          </label>
          <select
            value={opcion}
            onChange={(e) => setOpcion(e.target.value)}
            style={{ width: '100%', padding: 10, borderRadius: 8, background: '#1e293b', color: '#fff', border: '1px solid #334155', marginBottom: 16 }}
          >
            <option value="a">Candidato A</option>
            <option value="b">Candidato B</option>
            <option value="c">Candidato C</option>
            <option value="blanco">Blanco / Indeciso</option>
          </select>

          <label style={{ display: 'block', fontSize: 13, color: '#94a3b8', marginBottom: 6 }}>
            Número de línea (solo para evitar votos duplicados)
          </label>
          <input
            placeholder="Ej: 2216187067"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            style={{ width: '100%', padding: 10, borderRadius: 8, background: '#1e293b', color: '#fff', border: '1px solid #334155', marginBottom: 16, boxSizing: 'border-box' }}
          />

          <button
            onClick={votar}
            disabled={cargandoVoto}
            style={{
              width: '100%',
              padding: 12,
              borderRadius: 8,
              border: 'none',
              background: '#facc15',
              color: '#0f172a',
              fontWeight: 800,
              fontSize: 15,
              cursor: 'pointer',
            }}
          >
            {cargandoVoto ? 'Enviando...' : 'Enviar voto'}
          </button>

          {estadoVoto && (
            <p style={{ marginTop: 14, textAlign: 'center', color: '#38bdf8', fontWeight: 600 }}>
              {estadoVoto}
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
