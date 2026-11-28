import { obterSupabase, supabaseEstaConfigurado } from '@/lib/supabase'
import { estaSuspensa } from '@/utils/contas'

// =============================================================================
// SERVIÇO DA CONTA (só o que o Publicar usa)
// Veio do services/usuarios.js do PI. O resto daquele arquivo é da tela da equipe
// (suspender, reativar, senha provisória), que ficou no PI.
// =============================================================================

// A suspensão da própria conta (para avisar no Publicar e no Perfil).
// Não recebe argumentos.
// Devolve { suspensa, ate, motivo }. Se não der para ler, devolve suspensa: false
// (o banco barra de qualquer jeito: este aviso é só para a pessoa entender).
export async function buscarMinhaSuspensao() {
  if (!supabaseEstaConfigurado()) {
    return { suspensa: false, ate: null, motivo: '' }
  }

  const supabase = obterSupabase()
  const { data: sessao } = await supabase.auth.getUser()
  const id = sessao?.user?.id

  if (!id) {
    return { suspensa: false, ate: null, motivo: '' }
  }

  const { data } = await supabase
    .from('perfis_privados')
    .select('suspenso_ate, motivo_suspensao')
    .eq('id', id)
    .maybeSingle()

  return {
    suspensa: estaSuspensa(data?.suspenso_ate),
    ate: data?.suspenso_ate || null,
    motivo: data?.motivo_suspensao || '',
  }
}
