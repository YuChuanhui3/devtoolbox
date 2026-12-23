import { StrictMode, useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { expect, test } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { useAppStore } from '@/store/appStore';
import { SendToTool, useReceiveText } from './SendToTool';

function Destination() {
  const [left, setLeft] = useState('before');
  const [right, setRight] = useState('after');
  const receipt = useReceiveText('text-toolkit', left, right, setLeft, setRight);
  const navigate = useNavigate();
  return <>
    {receipt}
    <output>{left}|{right}</output>
    <button onClick={() => navigate(-1)}>back</button>
  </>;
}

test('sends both sides, restores them on undo and never replays a history entry', async () => {
  useAppStore.setState({ locale: 'zh' });
  function Source() {
    const navigate = useNavigate();
    return <>
      <SendToTool original="source" text="formatted" />
      <button onClick={() => navigate(1)}>forward</button>
    </>;
  }
  render(<StrictMode><I18nProvider><MemoryRouter>
    <Routes>
      <Route path="/" element={<Source />} />
      <Route path="/tools/text-toolkit" element={<Destination />} />
    </Routes>
  </MemoryRouter></I18nProvider></StrictMode>);
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'pair' } });
  expect(await screen.findByText('source|formatted')).toBeInTheDocument();
  fireEvent.click(screen.getByText('撤销导入'));
  expect(screen.getByText('before|after')).toBeInTheDocument();
  fireEvent.click(screen.getByText('back'));
  fireEvent.click(await screen.findByText('forward'));
  expect(await screen.findByText('before|after')).toBeInTheDocument();
  expect(screen.queryByText('撤销导入')).toBeNull();
});
