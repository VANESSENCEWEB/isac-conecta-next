import '@/components/EstadosDaPagina.css'

export default function Carregando() {
  return (
    <main className="estado estado_carregando" role="status">
      <span className="estado_leitor">Carregando...</span>
      <h1 className="estado_carregando_titulo">A vitrine do bairro</h1>
      <div className="estado_esqueleto_grade" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <div className="estado_esqueleto" key={index} />
        ))}
      </div>
    </main>
  )
}
