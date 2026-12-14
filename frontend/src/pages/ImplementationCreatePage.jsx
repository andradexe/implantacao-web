import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { ImplementationForm } from '../components/implementations/ImplementationForm';
import { api } from '../services/api';

export function ImplementationCreatePage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const clientId = searchParams.get('clientId');
  const appointmentId = searchParams.get('appointmentId');

  const [initialData, setInitialData] = useState(null);
  const [preselectedAppointment, setPreselectedAppointment] = useState(null);
  const [loading, setLoading] = useState(Boolean(id || appointmentId));

  useEffect(() => {
    if (id) {
      setLoading(true);
      api
        .get(`/implementations/${id}`)
        .then((res) => setInitialData(res.implementation))
        .finally(() => setLoading(false));
    } else if (appointmentId) {
      setLoading(true);
      api
        .get(`/appointments/${appointmentId}`)
        .then((res) => setPreselectedAppointment(res.appointment))
        .finally(() => setLoading(false));
    }
  }, [id, appointmentId]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-lg text-[#555D66]">
            Implantações /{' '}
            <span className="font-bold text-[#0B304B]">
              {id ? 'Editar Implantação' : 'Nova Implantação'}
            </span>
          </p>
          <p className="text-xs text-[#555D66] mt-0.5">
            Preencha os dados do cliente, treinamento, pontualidade e conclusão em uma única tela.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={() => navigate('/implantacoes')}>
          <ArrowLeft className="w-4 h-4" />
          Voltar à Listagem
        </Button>
      </div>

      {loading ? (
        <div className="bg-white rounded-[10px] border border-[#E5E7EB] p-12 text-center text-sm text-[#555D66]">
          Carregando informações...
        </div>
      ) : (
        <ImplementationForm
          initialData={initialData}
          preselectedClientId={clientId}
          preselectedAppointment={preselectedAppointment}
          onSaved={() => navigate('/implantacoes')}
          onCancel={() => navigate('/implantacoes')}
        />
      )}
    </div>
  );
}
