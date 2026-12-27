import { useEffect, useMemo, useState } from 'react';
import { supabase } from './lib/supabase';

interface DolarItem {
  casa: string;
  nombre: string;
  compra: number;
  venta: number;
}

interface CriptoData {
  bitcoin?: { usd: number };
  ethereum?: { usd: number };
  solana?: { usd: number };
  tether?: { usd: number };
}

interface ClimaData {
  temp: number;
  viento: number;
  codigo: number;
  humedad: number;
}

interface EspacioPresidencial {
  id: string;
  nombre: string;
  referente: string;
  foto: string;
  color: string;
  textoColor: string;
  nota: string;
}

interface ResultadoVoto {
  opcion: string;
  cantidad: number;
}

interface ComentarioDebate {
  id: number;
  alias: string;
  tipo: string;
  mensaje: string;
  respuesta_a: number | null;
  creado_en: string;
}

interface EspacioPublicitarioProps {
  titulo?: string;
  subtitulo?: string;
  href?: string;
  minHeight?: number;
}

const ESPACIOS_2027: EspacioPresidencial[] = [
  {
    id: 'lla',
    nombre: 'La Libertad Avanza',
    referente: 'Javier Milei',
    foto: '/referentes/lla.png',
    color: '#6d28d9',
    textoColor: '#ffffff',
    nota: 'Espacio de referencia',
  },
  {
    id: 'fp',
    nombre: 'Fuerza Patria / PJ',
    referente: 'Axel Kicillof',
    foto: '/referentes/fp.png',
    color: '#0284c7',
    textoColor: '#ffffff',
    nota: 'Espacio de referencia',
  },
  {
    id: 'pu',
    nombre: 'Provincias Unidas',
    referente: 'Espacio federal',
    foto: '/referentes/pu.png',
    color: '#ea580c',
    textoColor: '#ffffff',
    nota: 'Espacio de referencia',
  },
  {
    id: 'proucr',
    nombre: 'PRO / UCR',
    referente: 'Mauricio Macri / UCR',
    foto: '/referentes/proucr.png',
    color: '#facc15',
    textoColor: '#0f172a',
    nota: 'Espacio de referencia',
  },
  {
    id: 'fitu',
    nombre: 'Frente de Izquierda (FIT-U)',
    referente: 'Myriam Bregman',
    foto: '/referentes/fitu.png',
    color: '#be123c',
    textoColor: '#ffffff',
    nota: 'Espacio de referencia',
  },
  {
    id: 'blanco',
    nombre: 'Blanco / Indeciso',
    referente: 'Sin referente',
    foto: '/referentes/blanco.png',
    color: '#475569',
    textoColor: '#f8fafc',
    nota: 'Sin preferencia',
  },
];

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

function formatoFechaCorta(iso: string) {
  try {
    return new Date(iso).toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function EspacioPublicitario({
  titulo = 'Espacio publicitario',
  subtitulo = 'Consultá por auspicios locales',
  href,
  minHeight = 140,
}: EspacioPublicitarioProps) {
  const contenido = (
    <div
      style={{
        minHeight,
        borderRadius: 12,
        border: '1px dashed rgba(148, 163, 184, 0.45)',
        background: 'rgba(15, 23, 42, 0.75)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: 16,
        gap: 6,
        boxSizing: 'border-box',
      }}
    >
      <span
        style={{
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: 1.2,
          textTransform: 'uppercase',
          color: '#facc15',
          background: 'rgba(250, 204, 21, 0.12)',
          border: '1px solid rgba(250, 204, 21, 0.35)',
          padding: '3px 9px',
          borderRadius: 999,
        }}
      >
        {titulo}
      </span>
      <span style={{ fontSize: 12, color: '#94a3b8' }}>{subtitulo}</span>
    </div>
  );

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
      >
        {contenido}
      </a>
    );
  }

  return contenido;
}

export default function App() {
  const [dolares, setDolares] = useState<DolarItem[]>([]);
  const [criptos, setCriptos] = useState<CriptoData>({});
  const [ciudadIdx, setCiudadIdx] = useState(0);
  const [clima, setClima] = useState<ClimaData | null>(null);
  const [errorClima, setErrorClima] = useState('');
  const [puertoIdx, setPuertoIdx] = useState(0);
  const [ultimaAct, setUltimaAct] = useState('');

  const [opcion, setOpcion] = useState('lla');
  const [telefono, setTelefono] = useState('');
  const [estadoVoto, setEstadoVoto] = useState('');
  const [cargandoVoto, setCargandoVoto] = useState(false);

  const [resultados, setResultados] = useState<Record<string, number>>({});
  const [cargandoResultados, setCargandoResultados] = useState(false);

  const [comentarios, setComentarios] = useState<ComentarioDebate[]>([]);
  const [alias, setAlias] = useState('');
  const [tipoComentario, setTipoComentario] = useState<'Opinión' | 'Pregunta' | 'Frase'>('Opinión');
  const [mensaje, setMensaje] = useState('');
  const [respondiendoA, setRespondiendoA] = useState<ComentarioDebate | null>(null);
  const [estadoComentario, setEstadoComentario] = useState('');
  const [enviandoComentario, setEnviandoComentario] = useState(false);

  const cargarDatosEnVivo = async () => {
    try {
      const [resDolar, resCripto] = await Promise.all([
        fetch('https://dolarapi.com/v1/dolares'),
        fetch(
          'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,tether&vs_currencies=usd'
        ),
      ]);
      if (resDolar.ok) {
        const dataDolar: DolarItem[] = await resDolar.json();
        setDolares(
          dataDolar.filter((d) =>
            ['oficial', 'blue', 'bolsa', 'contadoconliqui', 'tarjeta', 'cripto'].includes(d.casa)
          )
        );
      }
      if (resCripto.ok) {
        setCriptos(await resCripto.json());
      }
      setUltimaAct(
        new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
      );
    } catch {
      // Silencioso
    }
  };

  const cargarClima = async (idx: number) => {
    const c = CIUDADES[idx];
    setErrorClima('');
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}¤t=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=America/Argentina/Buenos_Aires`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);

      if (!res.ok) {
        setErrorClima('Clima no disponible');
        return;
      }

      const json = await res.json();
      if (!json?.current) {
        setErrorClima('Sin datos de clima');
        return;
      }

      setClima({
        temp: Math.round(json.current.temperature_2m),
        humedad: json.current.relative_humidity_2m,
        viento: Math.round(json.current.wind_speed_10m),
        codigo: json.current.weather_code,
      });
    } catch {
      setErrorClima('Reintentando clima...');
      setTimeout(() => cargarClima(idx), 5000);
    }
  };

  const cargarResultados = async () => {
    setCargandoResultados(true);
    const { data, error } = await supabase.rpc('obtener_resultados_votos');
    setCargandoResultados(false);
    if (error || !Array.isArray(data)) return;

    const conteo: Record<string, number> = {};
    for (const row of data as ResultadoVoto[]) {
      conteo[row.opcion] = Number(row.cantidad) || 0;
    }
    setResultados(conteo);
  };

  const cargarComentarios = async () => {
    const { data, error } = await supabase
      .from('comentarios_debate')
      .select('id, alias, tipo, mensaje, respuesta_a, creado_en')
      .order('creado_en', { ascending: false })
      .limit(100);
    if (error || !data) return;
    setComentarios(data as ComentarioDebate[]);
  };

  useEffect(() => {
    cargarDatosEnVivo();
    cargarResultados();
    cargarComentarios();

    const intervaloDatos = setInterval(cargarDatosEnVivo, 60000);
    const intervaloComunidad = setInterval(() => {
      cargarResultados();
      cargarComentarios();
    }, 15000);

    return () => {
      clearInterval(intervaloDatos);
      clearInterval(intervaloComunidad);
    };
  }, []);

  useEffect(() => {
    setClima(null);
    cargarClima(ciudadIdx);
  }, [ciudadIdx]);

  const totalVotos = useMemo(
    () => ESPACIOS_2027.reduce((acc, esp) => acc + (resultados[esp.id] ?? 0), 0),
    [resultados]
  );

  const comentariosRaiz = useMemo(
    () => comentarios.filter((c) => c.respuesta_a === null),
    [comentarios]
  );

  const respuestasPorPadre = useMemo(() => {
    const mapa: Record<number, ComentarioDebate[]> = {};
    for (const c of comentarios) {
      if (c.respuesta_a !== null) {
        if (!mapa[c.respuesta_a]) mapa[c.respuesta_a] = [];
        mapa[c.respuesta_a].push(c);
      }
    }
    for (const key of Object.keys(mapa)) {
      mapa[Number(key)].sort((a, b) => a.creado_en.localeCompare(b.creado_en));
    }
    return mapa;
  }, [comentarios]);

  const votar = async () => {
    if (!telefono.trim()) {
      setEstadoVoto('Ingresá un número de línea para validar tu participación.');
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
    cargarResultados();
  };

  const publicarComentario = async () => {
    const limpio = mensaje.trim();
    if (!limpio) {
      setEstadoComentario('Escribí un mensaje antes de publicar.');
      return;
    }
    setEnviandoComentario(true);
    setEstadoComentario('');
    const { error } = await supabase.from('comentarios_debate').insert({
      alias: alias.trim() || 'Anónimo',
      tipo: respondiendoA ? 'Respuesta' : tipoComentario,
      mensaje: limpio,
      respuesta_a: respondiendoA ? respondiendoA.id : null,
    });
    setEnviandoComentario(false);
    if (error) {
      setEstadoComentario('No se pudo publicar: ' + error.message);
      return;
    }
    setMensaje('');
    setRespondiendoA(null);
    setEstadoComentario('Publicado en el muro.');
    cargarComentarios();
  };

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', background: '#0b1220', color: '#f1f5f9', minHeight: '100vh' }}>
      {/* BARRA SUPERIOR EN VIVO */}
      <header style={{ background: '#0f172a', borderBottom: '1px solid #1e293b', padding: '12px 16px' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <span style={{ background: '#2563eb', color: '#fff', fontWeight: 700, fontSize: 12, padding: '4px 8px', borderRadius: 6 }}>
              DÓLAR EN VIVO {ultimaAct && `· ${ultimaAct}`}
            </span>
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

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, fontSize: 13 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <span style={{ background: '#16a34a', color: '#fff', fontWeight: 700, fontSize: 11, padding: '3px 7px', borderRadius: 6 }}>
                CRIPTO USD
              </span>
              {criptos.bitcoin && <span><strong>BTC</strong> ${criptos.bitcoin.usd.toLocaleString('en-US')}</span>}
              {criptos.ethereum && <span><strong>ETH</strong> ${criptos.ethereum.usd.toLocaleString('en-US')}</span>}
              {criptos.solana && <span><strong>SOL</strong> ${criptos.solana.usd.toLocaleString('en-US')}</span>}
              {criptos.tether && <span><strong>USDT</strong> ${criptos.tether.usd.toFixed(2)}</span>}
            </div>

            <span style={{ color: '#334155' }}>|</span>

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
                <span style={{ color: '#94a3b8' }}>{errorClima || 'Cargando clima...'}</span>
              )}
            </div>

            <span style={{ color: '#334155' }}>|</span>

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

      {/* TÍTULO + AVISO NEUTRAL */}
      <section style={{ textAlign: 'center', padding: '28px 16px 18px' }}>
        <h1 style={{ fontSize: 38, margin: 0, fontWeight: 900, letterSpacing: -0.5 }}>
          Argentina <span style={{ color: '#facc15' }}>Vota 2027</span>
        </h1>
        <p
          style={{
            margin: '10px auto 0',
            display: 'inline-block',
            padding: '6px 14px',
            borderRadius: 999,
            background: '#1e293b',
            border: '1px solid #334155',
            color: '#e2e8f0',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          Sin bandera política · Solo para información
        </p>
      </section>

      {/* 6 FRANJAS VERTICALES IGUALES */}
      <section
        aria-label="Espacios presidenciales 2027"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
          width: '100%',
          minHeight: 320,
          borderTop: '1px solid rgba(255,255,255,0.12)',
          borderBottom: '1px solid rgba(255,255,255,0.12)',
        }}
      >
        {ESPACIOS_2027.map((esp) => {
          const seleccionado = opcion === esp.id;
          return (
            <button
              key={esp.id}
              type="button"
              onClick={() => setOpcion(esp.id)}
              style={{
                background: esp.color,
                color: esp.textoColor,
                border: 'none',
                borderRight: '1px solid rgba(255,255,255,0.18)',
                padding: '16px 0',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                alignItems: 'center',
                textAlign: 'center',
                minWidth: 0,
                overflowWrap: 'anywhere',
                outline: seleccionado ? '3px solid #ffffff' : 'none',
                outlineOffset: -3,
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.85, textTransform: 'uppercase', padding: '0 8px' }}>
                {esp.nota}
              </span>

              <img
                src={esp.foto}
                alt={esp.referente}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                style={{
                  width: '100%',
                  height: 150,
                  objectFit: 'contain',
                  borderRadius: 0,
                  border: 'none',
                  background: 'transparent',
                  margin: '10px 0',
                }}
              />

              <span style={{ fontSize: 16, fontWeight: 900, lineHeight: 1.2, padding: '0 8px' }}>
                {esp.nombre}
              </span>

              <span style={{ fontSize: 13, fontWeight: 700, opacity: 0.92, marginTop: 4, padding: '0 8px' }}>
                {esp.referente}
              </span>

              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: 999,
                  marginTop: 10,
                  background: seleccionado ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.18)',
                }}
              >
                {seleccionado ? 'Seleccionado' : 'Elegir'}
              </span>
            </button>
          );
        })}
      </section>

      {/* BANNER PUBLICITARIO HORIZONTAL */}
      <div style={{ maxWidth: 1380, margin: '18px auto 0', padding: '0 16px' }}>
        <EspacioPublicitario
          titulo="Espacio publicitario"
          subtitulo="Banner superior · Comercios, marcas o medios locales"
          minHeight={84}
        />
      </div>

      {/* ZONA INFERIOR DIVIDIDA: IZQUIERDA (VOTO + RESULTADOS) | DERECHA (MURO DE DEBATE) */}
      <main
        style={{
          maxWidth: 1380,
          margin: '20px auto',
          padding: '0 16px 36px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: 22,
          alignItems: 'start',
        }}
      >
        {/* COSTADO IZQUIERDO: FORMULARIO + RESULTADOS + CUADRO PUBLICITARIO */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          <section
            style={{
              background: '#111827',
              border: '1px solid #1e293b',
              borderRadius: 14,
              padding: 22,
            }}
          >
            <h2 style={{ marginTop: 0, fontSize: 20 }}>Confirmar participación anónima</h2>

            <label style={{ display: 'block', fontSize: 13, color: '#94a3b8', marginBottom: 6 }}>
              Espacio elegido
            </label>
            <select
              value={opcion}
              onChange={(e) => setOpcion(e.target.value)}
              style={{ width: '100%', padding: 10, borderRadius: 8, background: '#1e293b', color: '#fff', border: '1px solid #334155', marginBottom: 14 }}
            >
              {ESPACIOS_2027.map((esp) => (
                <option key={esp.id} value={esp.id}>{esp.nombre}</option>
              ))}
            </select>

            <label style={{ display: 'block', fontSize: 13, color: '#94a3b8', marginBottom: 6 }}>
              Número de línea (solo para evitar votos duplicados)
            </label>
            <input
              placeholder="Ej: 2216187067"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              style={{ width: '100%', padding: 10, borderRadius: 8, background: '#1e293b', color: '#fff', border: '1px solid #334155', marginBottom: 14, boxSizing: 'border-box' }}
            />

            <button
              type="button"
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
              <p style={{ marginTop: 12, textAlign: 'center', color: '#38bdf8', fontWeight: 600 }}>
                {estadoVoto}
              </p>
            )}
          </section>

          <section
            style={{
              background: '#111827',
              border: '1px solid #1e293b',
              borderRadius: 14,
              padding: 22,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 20 }}>Resultados en vivo</h2>
              <span style={{ fontSize: 12, color: '#94a3b8' }}>
                {cargandoResultados && totalVotos === 0 ? 'Cargando...' : `${totalVotos} votos`}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {ESPACIOS_2027.map((esp) => {
                const cant = resultados[esp.id] ?? 0;
                const pct = totalVotos > 0 ? (cant / totalVotos) * 100 : 0;
                return (
                  <div key={esp.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                      <span style={{ fontWeight: 700 }}>{esp.nombre}</span>
                      <span style={{ color: '#cbd5e1', fontVariantNumeric: 'tabular-nums' }}>
                        {pct.toFixed(1)}% ({cant})
                      </span>
                    </div>
                    <div style={{ height: 10, borderRadius: 999, background: '#1e293b', overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${pct}%`,
                          background: esp.color,
                          borderRadius: 999,
                          transition: 'width 0.4s ease',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <EspacioPublicitario
            titulo="Espacio publicitario"
            subtitulo="Cuadro lateral izquierdo · Sponsor disponible"
            minHeight={150}
          />
        </div>

        {/* COSTADO DERECHO: MURO DE DEBATE */}
        <section
          style={{
            background: '#111827',
            border: '1px solid #1e293b',
            borderRadius: 14,
            padding: 22,
            minWidth: 0,
          }}
        >
          <div style={{ marginBottom: 14 }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 20 }}>Muro de debate, frases y preguntas</h2>
            <p
              style={{
                margin: 0,
                fontSize: 13,
                color: '#fde047',
                background: 'rgba(250, 204, 21, 0.1)',
                border: '1px solid rgba(250, 204, 21, 0.3)',
                borderRadius: 8,
                padding: '8px 12px',
                fontWeight: 600,
              }}
            >
              Opiná, preguntá y respondé siempre con respeto.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <input
                placeholder="Tu alias (opcional)"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                maxLength={40}
                style={{ flex: '1 1 180px', padding: 10, borderRadius: 8, background: '#1e293b', color: '#fff', border: '1px solid #334155', boxSizing: 'border-box' }}
              />
              {!respondiendoA && (
                <select
                  value={tipoComentario}
                  onChange={(e) => setTipoComentario(e.target.value as 'Opinión' | 'Pregunta' | 'Frase')}
                  style={{ flex: '0 0 140px', padding: 10, borderRadius: 8, background: '#1e293b', color: '#fff', border: '1px solid #334155' }}
                >
                  <option value="Opinión">Opinión</option>
                  <option value="Pregunta">Pregunta</option>
                  <option value="Frase">Frase</option>
                </select>
              )}
            </div>

            {respondiendoA && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#1e293b', padding: '8px 12px', borderRadius: 8, fontSize: 12, gap: 8 }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  Respondiendo a <strong>{respondiendoA.alias}</strong>: "{respondiendoA.mensaje.slice(0, 60)}"
                </span>
                <button
                  type="button"
                  onClick={() => setRespondiendoA(null)}
                  style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer', fontWeight: 700, padding: 0 }}
                >
                  Cancelar
                </button>
              </div>
            )}

            <textarea
              placeholder="Escribí tu opinión, frase o pregunta (máximo 280 caracteres)..."
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
              maxLength={280}
              rows={3}
              style={{ width: '100%', padding: 10, borderRadius: 8, background: '#1e293b', color: '#fff', border: '1px solid #334155', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12, color: '#94a3b8' }}>{mensaje.length}/280</span>
              <button
                type="button"
                onClick={publicarComentario}
                disabled={enviandoComentario}
                style={{
                  padding: '10px 20px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#38bdf8',
                  color: '#0f172a',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {enviandoComentario ? 'Publicando...' : respondiendoA ? 'Publicar respuesta' : 'Publicar'}
              </button>
            </div>

            {estadoComentario && (
              <p style={{ margin: 0, fontSize: 13, color: '#38bdf8' }}>{estadoComentario}</p>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 540, overflowY: 'auto', paddingRight: 4 }}>
            {comentariosRaiz.length === 0 ? (
              <p style={{ color: '#94a3b8', fontSize: 14, margin: 0 }}>
                Todavía no hay mensajes. Sé el primero en abrir el debate.
              </p>
            ) : (
              comentariosRaiz.map((c) => {
                const respuestas = respuestasPorPadre[c.id] ?? [];
                return (
                  <article
                    key={c.id}
                    style={{
                      background: '#0f172a',
                      border: '1px solid #1e293b',
                      borderRadius: 10,
                      padding: 14,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 14 }}>{c.alias}</strong>
                        <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: '#1e293b', color: '#facc15' }}>
                          {c.tipo}
                        </span>
                      </div>
                      <span style={{ fontSize: 11, color: '#64748b' }}>{formatoFechaCorta(c.creado_en)}</span>
                    </div>

                    <p style={{ margin: '0 0 8px', fontSize: 14, lineHeight: 1.45, color: '#e2e8f0', overflowWrap: 'anywhere' }}>
                      {c.mensaje}
                    </p>

                    <button
                      type="button"
                      onClick={() => setRespondiendoA(c)}
                      style={{ background: 'transparent', border: 'none', color: '#38bdf8', fontSize: 12, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                    >
                      Responder
                    </button>

                    {respuestas.length > 0 && (
                      <div style={{ marginTop: 10, paddingLeft: 14, borderLeft: '2px solid #334155', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {respuestas.map((r) => (
                          <div key={r.id} style={{ background: '#1e293b', borderRadius: 8, padding: 10 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                              <strong>{r.alias}</strong>
                              <span style={{ color: '#94a3b8' }}>{formatoFechaCorta(r.creado_en)}</span>
                            </div>
                            <p style={{ margin: 0, fontSize: 13, color: '#e2e8f0', overflowWrap: 'anywhere' }}>{r.mensaje}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </section>
      </main>

      {/* FILA DE CUADROS PUBLICITARIOS AL PIE */}
      <footer style={{ maxWidth: 1380, margin: '0 auto', padding: '0 16px 48px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 14,
          }}
        >
          <EspacioPublicitario titulo="Espacio publicitario" subtitulo="Cuadro 1 · 1:1" minHeight={150} />
          <EspacioPublicitario titulo="Espacio publicitario" subtitulo="Cuadro 2 · 1:1" minHeight={150} />
          <EspacioPublicitario titulo="Espacio publicitario" subtitulo="Cuadro 3 · 1:1" minHeight={150} />
          <EspacioPublicitario titulo="Espacio publicitario" subtitulo="Cuadro 4 · 1:1" minHeight={150} />
        </div>
      </footer>
    </div>
  );
}
