import { useState } from 'react';
import { supabase } from './lib/supabase';

export default function App() {
  const [opcion, setOpcion] = useState('a');
  const [telefono, setTelefono] = useState('');
  const [estado, setEstado] = useState('');

  const votar = async () => {
    setEstado('Enviando...');
    const { data, error } = await supabase.rpc('registrar_voto_anonimo', {
      p_telefono_hash: telefono.trim(),
      p_opcion: opcion,
    });
    if (error) return setEstado('Error: ' + error.message);
    setEstado(data?.mensaje || 'Listo');
  };

  return (
    <div style={{ padding: 24, fontFamily: 'sans-serif', maxWidth: 420 }}>
      <h2>Argentina Vota 2027 (Prueba Supabase)</h2>
      <select value={opcion} onChange={(e) => setOpcion(e.target.value)}>
        <option value="a">Candidato A</option>
        <option value="b">Candidato B</option>
        <option value="c">Candidato C</option>
        <option value="blanco">Blanco / Indeciso</option>
      </select>
      <br /><br />
      <input
        placeholder="Teléfono de prueba"
        value={telefono}
        onChange={(e) => setTelefono(e.target.value)}
      />
      <br /><br />
      <button onClick={votar}>Enviar voto</button>
      <p>{estado}</p>
    </div>
  );
}