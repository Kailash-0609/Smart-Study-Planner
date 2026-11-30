import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';

// GET helper: returns { data, loading, error, reload, setData }
export default function useFetch(url, params) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const key = JSON.stringify(params || {});
  const reload = useCallback(async () => {
    setLoading(true); setError('');
    try { setData((await api.get(url, { params })).data); } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, key]);
  useEffect(() => { reload(); }, [reload]);
  return { data, loading, error, reload, setData };
}
