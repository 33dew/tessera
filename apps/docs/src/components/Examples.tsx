import {
  Accordion,
  AlertDialog,
  Breadcrumbs,
  Button,
  ButtonGroup,
  Checkbox,
  CheckboxGroup,
  ColorPicker,
  ColorPickerPopover,
  Combobox,
  type ComboboxOption,
  ContextMenu,
  Drawer,
  Field,
  FileDrop,
  type FileStatus,
  HoverCard,
  IconButton,
  Kbd,
  Menu,
  Modal,
  NumberField,
  Pagination,
  PasswordField,
  PinInput,
  Popover,
  RadioCards,
  RadioGroup,
  SearchField,
  Select,
  Sidebar,
  Slider,
  Spinner,
  SplitButton,
  Stepper,
  Switch,
  Tabs,
  Textarea,
  TextField,
  ToastProvider,
  Tooltip,
  Topbar,
  toast,
} from "@tesseraui/react";
import { type ReactElement, type ReactNode, useState } from "react";

function Demo({
  children,
  column = false,
}: {
  children: ReactNode;
  column?: boolean;
}): ReactElement {
  return (
    <div className="ts-demo not-content" data-column={column ? "" : undefined}>
      {children}
    </div>
  );
}

function Svg({ d }: { d: string }): ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

const plus = <Svg d="M12 5v14M5 12h14" />;
const refresh = <Svg d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" />;
const trash = <Svg d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />;
const list = <Svg d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />;
const board = <Svg d="M4 4h6v16H4ZM14 4h6v10h-6Z" />;
const copy = <Svg d="M9 9h11v11H9ZM5 15H4V4h11v1" />;
const edit = <Svg d="M4 20h4L19 9l-4-4L4 16ZM14 6l4 4" />;
const more = <Svg d="M5 12h.01M12 12h.01M19 12h.01" />;
const download = <Svg d="M12 3v12M7 10l5 5 5-5M5 21h14" />;
const chevronDown = <Svg d="m6 9 6 6 6-6" />;

export function ButtonExample(): ReactElement {
  const [saving, setSaving] = useState(false);
  return (
    <Demo>
      <Button variant="primary" startIcon={plus}>
        Utwórz fakturę
      </Button>
      <Button>Eksportuj</Button>
      <Button variant="outline">Filtruj</Button>
      <Button variant="ghost">Odrzuć</Button>
      <Button variant="danger" startIcon={trash}>
        Usuń
      </Button>
      <Button variant="link">Zobacz fakturę</Button>
      <Button
        variant="primary"
        loading={saving}
        onClick={() => {
          setSaving(true);
          window.setTimeout(() => setSaving(false), 1500);
        }}
      >
        Zapisz
      </Button>
    </Demo>
  );
}

export function IconButtonExample(): ReactElement {
  return (
    <Demo>
      <IconButton aria-label="Odśwież" tooltip shortcut="R">
        {refresh}
      </IconButton>
      <IconButton variant="outline" aria-label="Dodaj">
        {plus}
      </IconButton>
      <IconButton variant="danger" aria-label="Usuń zamówienie">
        {trash}
      </IconButton>
      <IconButton size="sm" aria-label="Odśwież (mały)">
        {refresh}
      </IconButton>
      <IconButton loading aria-label="Zapisywanie">
        {refresh}
      </IconButton>
    </Demo>
  );
}

export function ButtonGroupExample(): ReactElement {
  const [view, setView] = useState("list");
  return (
    <Demo column>
      <ButtonGroup aria-label="Zakres dat" defaultValue="week">
        <ButtonGroup.Item value="day">Dzień</ButtonGroup.Item>
        <ButtonGroup.Item value="week">Tydzień</ButtonGroup.Item>
        <ButtonGroup.Item value="month">Miesiąc</ButtonGroup.Item>
      </ButtonGroup>
      <ButtonGroup aria-label="Widok" value={view} onValueChange={setView}>
        <ButtonGroup.Item value="list" aria-label="Lista" startIcon={list} />
        <ButtonGroup.Item value="board" aria-label="Tablica" startIcon={board} />
      </ButtonGroup>
      <ButtonGroup aria-label="Akcje" attached={false}>
        <Button variant="outline">Eksportuj</Button>
        <Button variant="ghost">Archiwizuj</Button>
      </ButtonGroup>
    </Demo>
  );
}

export function SpinnerExample(): ReactElement {
  return (
    <Demo>
      <Spinner />
      <Spinner label="Ładowanie zamówień" />
      <Button loading>Zapisz</Button>
    </Demo>
  );
}

export function KbdExample(): ReactElement {
  return (
    <Demo>
      <span>
        Szukaj: <Kbd>⌘</Kbd> <Kbd>K</Kbd>
      </span>
      <span>
        Zapisz: <Kbd>Ctrl</Kbd> + <Kbd>S</Kbd>
      </span>
    </Demo>
  );
}

export function FieldExample(): ReactElement {
  const [email, setEmail] = useState("finanse@northwind");
  const invalid = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  return (
    <Demo column>
      <Field
        label="E-mail do faktur"
        required
        description="Tu wysyłamy faktury i potwierdzenia płatności."
        error={invalid ? "Wpisz pełny adres, np. imie@firma.pl" : undefined}
      >
        <TextField type="email" value={email} onValueChange={setEmail} />
      </Field>
      <Field label="Numer zamówienia" optional="Opcjonalne">
        <TextField placeholder="np. PO-2026-118" />
      </Field>
      <Field label="Notatka" maxLength={60} counter>
        <TextField defaultValue="Dostawa do rampy B" />
      </Field>
    </Demo>
  );
}

export function TextFieldExample(): ReactElement {
  return (
    <Demo column>
      <Field label="Kwota">
        <TextField startAddon="€" endAddon="EUR" defaultValue="4120,00" inputMode="decimal" />
      </Field>
      <Field label="Waga paczki">
        <TextField suffix="kg" defaultValue="12,5" inputMode="decimal" />
      </Field>
      <Field label="Klient">
        <TextField defaultValue="Northwind Traders" clearable clearLabel="Wyczyść klienta" />
      </Field>
      <Field label="Nazwa firmy" readOnly>
        <TextField defaultValue="Northwind sp. z o.o." />
      </Field>
    </Demo>
  );
}

export function PasswordFieldExample(): ReactElement {
  return (
    <Demo column>
      <Field label="Hasło">
        <PasswordField
          defaultValue="Tr4vel-Oak-91"
          autoComplete="new-password"
          toggleLabel="Pokaż hasło"
        />
      </Field>
    </Demo>
  );
}

export function SearchFieldExample(): ReactElement {
  const [query, setQuery] = useState("");
  return (
    <Demo column>
      <SearchField
        aria-label="Szukaj zamówień"
        placeholder="Szukaj zamówień, klientów, faktur"
        value={query}
        onValueChange={setQuery}
        clearLabel="Wyczyść wyszukiwanie"
      />
    </Demo>
  );
}

export function TextareaExample(): ReactElement {
  return (
    <Demo column>
      <Field
        label="Uwagi do dostawy"
        description="Rośnie do 8 linii, potem się przewija."
        maxLength={280}
        counter
      >
        <Textarea defaultValue="Zostawić przy rampie, brama B. Recepcja zamknięta w piątki od 16:00." />
      </Field>
    </Demo>
  );
}

export function NumberFieldExample(): ReactElement {
  const [value, setValue] = useState<number | null>(1250);
  return (
    <Demo column>
      <Field label="Budżet miesięczny" description={`Wartość: ${value ?? "brak"}`}>
        <NumberField
          value={value}
          onValueChange={setValue}
          min={0}
          max={50000}
          step={50}
          locale="pl-PL"
          formatOptions={{ style: "currency", currency: "PLN", useGrouping: "always" }}
          decrementLabel="Zmniejsz o 50"
          incrementLabel="Zwiększ o 50"
        />
      </Field>
      <Field label="Liczba miejsc">
        <NumberField
          defaultValue={1}
          min={1}
          max={500}
          decrementLabel="Mniej"
          incrementLabel="Więcej"
        />
      </Field>
    </Demo>
  );
}

export function CheckboxExample(): ReactElement {
  return (
    <Demo column>
      <Checkbox label="Akceptuję regulamin" required />
      <Checkbox label="Wysyłaj podsumowanie" description="Codziennie o 9:00" defaultChecked />
      <Checkbox label="Częściowo zaznaczone" defaultChecked="indeterminate" />
      <Checkbox label="Wyłączone" disabled />
      <Checkbox label="Tylko do odczytu" readOnly defaultChecked />
    </Demo>
  );
}

export function CheckboxGroupExample(): ReactElement {
  const [value, setValue] = useState<string[]>(["deploys"]);
  return (
    <Demo column>
      <CheckboxGroup
        label="Powiadamiaj mnie o"
        name="events"
        value={value}
        onValueChange={setValue}
      >
        <CheckboxGroup.SelectAll label="Wszystkie zdarzenia" />
        <CheckboxGroup.Items>
          <Checkbox value="deploys" label="Wdrożenia" />
          <Checkbox value="builds" label="Nieudane buildy" />
          <Checkbox value="invoices" label="Opłacone faktury" />
        </CheckboxGroup.Items>
      </CheckboxGroup>
    </Demo>
  );
}

export function RadioGroupExample(): ReactElement {
  return (
    <Demo>
      <RadioGroup label="Okres rozliczeniowy" name="cycle" defaultValue="annual">
        <RadioGroup.Item value="monthly" label="Miesięcznie" description="1. dnia miesiąca" />
        <RadioGroup.Item value="annual" label="Rocznie" description="15% taniej" />
        <RadioGroup.Item
          value="custom"
          label="Indywidualnie"
          description="Tylko Enterprise"
          disabled
        />
      </RadioGroup>
      <RadioGroup label="Waluta" name="currency" orientation="horizontal" defaultValue="PLN">
        <RadioGroup.Item value="EUR" label="EUR" />
        <RadioGroup.Item value="PLN" label="PLN" />
        <RadioGroup.Item value="USD" label="USD" />
      </RadioGroup>
    </Demo>
  );
}

export function RadioCardsExample(): ReactElement {
  return (
    <Demo column>
      <RadioCards label="Plan" name="plan" defaultValue="team" columns={3}>
        <RadioCards.Item value="starter" label="Starter" description="Do 3 osób, 1 projekt" />
        <RadioCards.Item value="team" label="Team" description="Bez limitu projektów, audyt" />
        <RadioCards.Item
          value="enterprise"
          label="Enterprise"
          description="Wymaga umowy rocznej"
          disabled
        />
      </RadioCards>
    </Demo>
  );
}

export function SwitchExample(): ReactElement {
  return (
    <Demo column>
      <Switch
        label="Uwierzytelnianie dwuskładnikowe"
        description="Wymagane dla administratorów"
        defaultChecked
      />
      <Switch label="Cotygodniowe podsumowanie" />
      <Switch label="Synchronizacja z księgowością" loading />
      <Switch label="Zarządzane przez organizację" disabled defaultChecked />
    </Demo>
  );
}

export function SliderExample(): ReactElement {
  const [range, setRange] = useState([40, 180]);
  return (
    <Demo column>
      <Field label="Rabat">
        <Slider defaultValue={[25]} max={50} getValueText={(value) => `${value}%`} />
      </Field>
      <Field label="Wartość zamówienia">
        <Slider
          value={range}
          onValueChange={setRange}
          max={200}
          step={5}
          largeStep={50}
          thumbLabels={["Minimalna wartość", "Maksymalna wartość"]}
          marks={[0, 50, 100, 150, 200].map((value) => ({ value, label: `${value} zł` }))}
        />
      </Field>
    </Demo>
  );
}

export function PinInputExample(): ReactElement {
  const [done, setDone] = useState<string | null>(null);
  return (
    <Demo column>
      <Field label="Kod weryfikacyjny" description={done ? `Wpisano: ${done}` : "Wysłany SMS-em"}>
        <PinInput
          length={6}
          groupSize={3}
          name="code"
          onComplete={setDone}
          getCellLabel={(n, m) => `Znak ${n} z ${m}`}
        />
      </Field>
    </Demo>
  );
}

interface DemoFile {
  id: number;
  name: string;
  size: number;
  status: FileStatus;
  error?: string;
}

export function FileDropExample(): ReactElement {
  const [files, setFiles] = useState<DemoFile[]>([]);
  return (
    <Demo column>
      <FileDrop
        label="Upuść faktury tutaj"
        browseLabel="albo wybierz z dysku"
        hint="PDF, PNG albo CSV, do 5 MB"
        accept=".pdf,.png,.csv"
        maxSize={5_000_000}
        multiple
        onFilesAdded={(accepted, rejected) =>
          setFiles((current) => [
            ...current,
            ...accepted.map((file, index) => ({
              id: Date.now() + index,
              name: file.name,
              size: file.size,
              status: "done" as const,
            })),
            ...rejected.map(({ file }, index) => ({
              id: Date.now() + accepted.length + index,
              name: file.name,
              size: file.size,
              status: "error" as const,
              error: "Nieobsługiwany typ albo za duży plik.",
            })),
          ])
        }
      />
      {files.length > 0 ? (
        <FileDrop.List title="Pliki">
          {files.map((file) => (
            <FileDrop.Item
              key={file.id}
              name={file.name}
              size={file.size}
              status={file.status}
              error={file.error}
              locale="pl-PL"
              onRemove={() => setFiles((current) => current.filter((item) => item.id !== file.id))}
            />
          ))}
        </FileDrop.List>
      ) : null}
    </Demo>
  );
}

export function ColorPickerExample(): ReactElement {
  const [color, setColor] = useState("#2F7FD8");
  return (
    <Demo column>
      <ColorPicker
        aria-label="Kolor etykiety"
        value={color}
        onValueChange={setColor}
        name="color"
      />
      <code>{color}</code>
    </Demo>
  );
}

export function ColorPickerPopoverExample(): ReactElement {
  const [color, setColor] = useState("#00897B");
  return (
    <Demo>
      <Field label="Kolor projektu">
        <ColorPickerPopover value={color} onValueChange={setColor} />
      </Field>
    </Demo>
  );
}

export function SplitButtonExample(): ReactElement {
  const [last, setLast] = useState("—");
  return (
    <Demo>
      <SplitButton
        variant="primary"
        onClick={() => setLast("produkcja")}
        menuLabel="Więcej opcji wdrożenia"
        menu={
          <>
            <Menu.Item onSelect={() => setLast("staging")}>Wdróż na staging</Menu.Item>
            <Menu.Item onSelect={() => setLast("zaplanowane")}>Zaplanuj wdrożenie…</Menu.Item>
          </>
        }
      >
        Wdróż na produkcję
      </SplitButton>
      <span>Ostatnio: {last}</span>
    </Demo>
  );
}

export function PopoverExample(): ReactElement {
  return (
    <Demo>
      <Popover.Root>
        <Popover.Trigger asChild>
          <Button variant="outline">Udostępnij</Button>
        </Popover.Trigger>
        <Popover.Content side="bottom">
          <Popover.Title>Udostępnij fakturę</Popover.Title>
          <Popover.Description>Każdy z linkiem może ją zobaczyć.</Popover.Description>
          <TextField aria-label="Link do faktury" readOnly defaultValue="tessera.app/i/7f3c9e1" />
          <Popover.Close asChild>
            <Button size="sm">Gotowe</Button>
          </Popover.Close>
          <Popover.Arrow />
        </Popover.Content>
      </Popover.Root>
      <Popover.Root>
        <Popover.Trigger asChild>
          <Button variant="ghost">Termin dostawy</Button>
        </Popover.Trigger>
        <Popover.Content side="top">
          <Popover.Title>Szacowana dostawa</Popover.Title>
          <Popover.Description>2–3 dni robocze z DHL Express.</Popover.Description>
          <Popover.Arrow />
        </Popover.Content>
      </Popover.Root>
    </Demo>
  );
}

export function TooltipExample(): ReactElement {
  return (
    <Tooltip.Provider>
      <Demo>
        <Tooltip content="Duplikuj zamówienie" shortcut="⌘D">
          <Button variant="outline" startIcon={copy}>
            Duplikuj
          </Button>
        </Tooltip>
        <IconButton aria-label="Edytuj" tooltip>
          {edit}
        </IconButton>
        <Tooltip content="Tylko właściciel może usuwać projekty">
          <Button variant="danger" aria-disabled="true" startIcon={trash}>
            Usuń
          </Button>
        </Tooltip>
      </Demo>
    </Tooltip.Provider>
  );
}

export function HoverCardExample(): ReactElement {
  return (
    <Demo>
      <span>
        Zatwierdziła{" "}
        <HoverCard.Root>
          <HoverCard.Trigger href="#">Ola Nowak</HoverCard.Trigger>
          <HoverCard.Content>
            <strong>Ola Nowak</strong>
            <span>Finance lead · Northwind Ltd.</span>
            <Button size="sm" variant="outline">
              Napisz wiadomość
            </Button>
            <HoverCard.Arrow />
          </HoverCard.Content>
        </HoverCard.Root>{" "}
        4 grudnia o 16:08
      </span>
    </Demo>
  );
}

export function MenuExample(): ReactElement {
  const [archived, setArchived] = useState(true);
  const [sort, setSort] = useState("newest");
  const [last, setLast] = useState("—");
  return (
    <Demo>
      <Menu.Root>
        <Menu.Trigger asChild>
          <Button variant="outline" endIcon={chevronDown}>
            Akcje
          </Button>
        </Menu.Trigger>
        <Menu.Content align="start">
          <Menu.Group>
            <Menu.Label>Zamówienie #10492</Menu.Label>
            <Menu.Item icon={edit} shortcut="⌘E" onSelect={() => setLast("edycja")}>
              Edytuj
            </Menu.Item>
            <Menu.Item icon={copy} shortcut="⌘D" onSelect={() => setLast("duplikat")}>
              Duplikuj
            </Menu.Item>
            <Menu.Sub>
              <Menu.SubTrigger>Przenieś do magazynu</Menu.SubTrigger>
              <Menu.SubContent>
                <Menu.Item onSelect={() => setLast("Warszawa")}>Warszawa</Menu.Item>
                <Menu.Item onSelect={() => setLast("Gdańsk")}>Gdańsk</Menu.Item>
                <Menu.Item onSelect={() => setLast("Berlin")}>Berlin</Menu.Item>
              </Menu.SubContent>
            </Menu.Sub>
          </Menu.Group>
          <Menu.Separator />
          <Menu.CheckboxItem checked={archived} onCheckedChange={setArchived}>
            Pokaż archiwalne
          </Menu.CheckboxItem>
          <Menu.Separator />
          <Menu.Group>
            <Menu.Label>Sortuj</Menu.Label>
            <Menu.RadioGroup value={sort} onValueChange={setSort}>
              <Menu.RadioItem value="newest">Najnowsze</Menu.RadioItem>
              <Menu.RadioItem value="amount">Kwota</Menu.RadioItem>
            </Menu.RadioGroup>
          </Menu.Group>
          <Menu.Separator />
          <Menu.Item icon={download} disabled>
            Eksport do PDF
          </Menu.Item>
          <Menu.Item variant="danger" icon={trash} onSelect={() => setLast("usunięcie")}>
            Usuń zamówienie
          </Menu.Item>
        </Menu.Content>
      </Menu.Root>
      <span>Ostatnio: {last}</span>
    </Demo>
  );
}

export function ContextMenuExample(): ReactElement {
  const [last, setLast] = useState("—");
  return (
    <Demo column>
      <ContextMenu.Root>
        <ContextMenu.Trigger asChild>
          {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the row is focusable so Shift+F10 can open its menu */}
          <div className="ts-demo-row" tabIndex={0}>
            invoice-oct-2026.pdf · 201 KB
          </div>
        </ContextMenu.Trigger>
        <ContextMenu.Content aria-label="invoice-oct-2026.pdf">
          <ContextMenu.Item shortcut="↵" onSelect={() => setLast("otwórz")}>
            Otwórz
          </ContextMenu.Item>
          <ContextMenu.Item shortcut="F2" onSelect={() => setLast("zmień nazwę")}>
            Zmień nazwę
          </ContextMenu.Item>
          <ContextMenu.Separator />
          <ContextMenu.Item variant="danger" icon={trash} onSelect={() => setLast("usuń")}>
            Usuń
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Root>
      <span>Kliknij prawym przyciskiem albo naciśnij Shift+F10 na wierszu. Ostatnio: {last}</span>
    </Demo>
  );
}

export function ModalExample(): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <Demo>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Zaproś osobę do zespołu"
        description="Dostanie dostęp do Northwind Billing."
        trigger={<Button variant="primary">Zaproś</Button>}
        footer={
          <>
            <Modal.Close asChild>
              <Button variant="outline">Anuluj</Button>
            </Modal.Close>
            <Button variant="primary" type="submit" form="docs-invite">
              Wyślij zaproszenie
            </Button>
          </>
        }
      >
        <form
          id="docs-invite"
          onSubmit={(event) => {
            event.preventDefault();
            setOpen(false);
          }}
        >
          <Field label="Służbowy e-mail" required>
            <TextField type="email" />
          </Field>
        </form>
      </Modal>
    </Demo>
  );
}

export function AlertDialogExample(): ReactElement {
  return (
    <Demo>
      <AlertDialog
        title="Usunąć projekt „northwind-billing”?"
        description="Usuwa 1 284 zamówienia i 412 faktur. Tego nie da się cofnąć."
        confirmLabel="Usuń projekt"
        confirmIcon={trash}
        cancelLabel="Anuluj"
        confirmationText="northwind-billing"
        onConfirm={() => new Promise<void>((resolve) => window.setTimeout(resolve, 800))}
        trigger={
          <Button variant="danger" startIcon={trash}>
            Usuń projekt
          </Button>
        }
      />
    </Demo>
  );
}

export function DrawerExample(): ReactElement {
  return (
    <Demo>
      <Drawer
        title="Zamówienie #10492"
        description="Bergmann Logistik GmbH · złożone 2 grudnia"
        closeLabel="Zamknij"
        trigger={<Button variant="outline">Otwórz zamówienie</Button>}
        actions={
          <IconButton aria-label="Więcej akcji" variant="ghost">
            {more}
          </IconButton>
        }
        footer={
          <Drawer.Close asChild>
            <Button variant="primary">Oznacz jako dostarczone</Button>
          </Drawer.Close>
        }
      >
        <p>W drodze do Berlina. Szacowana dostawa: 7 grudnia.</p>
      </Drawer>
      <Drawer
        title="Filtry"
        sheet="always"
        closeLabel="Zamknij"
        trigger={<Button variant="ghost">Arkusz od dołu</Button>}
      >
        <CheckboxGroup label="Status" defaultValue={["paid"]}>
          <Checkbox value="paid" label="Opłacone" />
          <Checkbox value="shipped" label="Wysłane" />
          <Checkbox value="returned" label="Zwrócone" />
        </CheckboxGroup>
      </Drawer>
    </Demo>
  );
}

export function ToastExample(): ReactElement {
  return (
    <ToastProvider label="Powiadomienia" dismissLabel="Zamknij powiadomienie" undoLabel="Cofnij">
      <Demo>
        <Button
          onClick={() =>
            toast.success("Faktura wysłana", { description: "INV-2026-0412 poszła do klienta." })
          }
        >
          Sukces
        </Button>
        <Button
          onClick={() =>
            toast.error("Nie udało się zsynchronizować", {
              action: { label: "Ponów", onClick: () => {} },
            })
          }
        >
          Błąd z akcją
        </Button>
        <Button
          onClick={() =>
            toast("Zamówienie #10488 usunięte", {
              undo: { onUndo: () => toast.info("Przywrócono zamówienie #10488") },
            })
          }
        >
          Z cofnięciem
        </Button>
        <Button
          onClick={() =>
            toast.promise(new Promise((resolve) => window.setTimeout(resolve, 1500)), {
              loading: "Eksportuję 1 284 zamówienia…",
              success: "Eksport gotowy",
              error: "Eksport się nie udał",
            })
          }
        >
          Ładowanie → sukces
        </Button>
      </Demo>
    </ToastProvider>
  );
}

const home = <Svg d="M3 11 12 4l9 7M5 10v10h14V10" />;
const box = <Svg d="M3 7l9-4 9 4v10l-9 4-9-4ZM3 7l9 4 9-4M12 11v10" />;
const users = (
  <Svg d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a5 5 0 0 0-5-5" />
);
const receipt = <Svg d="M6 3h12v18l-3-2-3 2-3-2-3 2ZM9 8h6M9 12h6" />;
const settings = (
  <Svg d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19 12l2-1-2-4-2 1-2-1V5h-4v2L9 8 7 7l-2 4 2 1v0l-2 1 2 4 2-1 2 1v2h4v-2l2-1 2 1 2-4Z" />
);

export function SelectExample(): ReactElement {
  return (
    <Demo column>
      <Field label="Magazyn" description="Skąd wyślemy zamówienie.">
        <Select
          name="warehouse"
          placeholder="Wybierz magazyn"
          defaultValue="waw"
          options={[
            {
              label: "Polska",
              options: [
                { value: "waw", label: "Warszawa", code: "WAW-1" },
                { value: "gdn", label: "Gdańsk", code: "GDN-2" },
                { value: "poz", label: "Poznań", code: "POZ-1", disabled: true },
              ],
            },
            {
              label: "Niemcy",
              options: [
                { value: "ber", label: "Berlin", code: "BER-3" },
                { value: "ham", label: "Hamburg", code: "HAM-1" },
              ],
            },
          ]}
        />
      </Field>
      <Field label="Kanały powiadomień">
        <Select
          multiple
          name="channels"
          placeholder="Brak"
          defaultValue={["email", "slack"]}
          options={[
            { value: "email", label: "E-mail", description: "Codzienne podsumowanie" },
            { value: "slack", label: "Slack", description: "Kanał #zamowienia" },
            { value: "sms", label: "SMS", description: "Tylko pilne" },
          ]}
        />
      </Field>
    </Demo>
  );
}

const customers: ComboboxOption[] = [
  "Bergmann Logistik GmbH",
  "Contoso Sp. z o.o.",
  "Fabrikam Polska",
  "Northwind Ltd.",
  "Litware S.A.",
  "Tailspin Toys",
  "Wide World Importers",
].map((label, index) => ({ value: `c-${index}`, label, group: label[0] }));

const tags: ComboboxOption[] = ["pilne", "zwrot", "B2B", "eksport", "reklamacja"].map((label) => ({
  value: label,
  label,
}));

export function ComboboxExample(): ReactElement {
  const [tagOptions, setTagOptions] = useState(tags);
  return (
    <Demo column>
      <Field label="Klient">
        <Combobox
          name="customer"
          placeholder="Szukaj klienta…"
          options={customers}
          labels={{
            noResults: (query) => `Brak wyników dla „${query}”`,
            results: (count) => `Wyniki: ${count}`,
          }}
        />
      </Field>
      <Field label="Etykiety">
        <Combobox
          multiple
          creatable
          name="tags"
          placeholder="Dodaj etykietę…"
          defaultValue={["pilne", "B2B"]}
          options={tagOptions}
          onCreate={(query) => {
            const option = { value: query, label: query };
            setTagOptions((current) => [...current, option]);
            return option;
          }}
          labels={{
            create: (query) => `Utwórz „${query}”`,
            removeTag: (label) => `Usuń ${label}`,
          }}
        />
      </Field>
    </Demo>
  );
}

export function TabsExample(): ReactElement {
  return (
    <Demo column>
      <Tabs
        aria-label="Klient"
        items={[
          { value: "overview", label: "Przegląd", content: <p>Northwind Ltd., klient od 2019.</p> },
          {
            value: "orders",
            label: "Zamówienia",
            count: "1 284",
            content: <p>Ostatnie zamówienia.</p>,
          },
          { value: "invoices", label: "Faktury", count: 42, content: <p>Faktury i korekty.</p> },
          { value: "contracts", label: "Umowy", disabled: true },
        ]}
      />
      <Tabs
        aria-label="Okres"
        variant="segmented"
        activationMode="manual"
        defaultValue="30d"
        items={[
          { value: "7d", label: "7 dni" },
          { value: "30d", label: "30 dni" },
          { value: "q", label: "Kwartał" },
          { value: "y", label: "Rok" },
        ]}
      />
    </Demo>
  );
}

export function AccordionExample(): ReactElement {
  return (
    <Demo column>
      <Accordion
        collapsible
        defaultValue="shipping"
        items={[
          {
            value: "shipping",
            title: "Zasady wysyłki",
            meta: "4 zasady",
            content: "Zamówienia powyżej 500 zł wysyłamy za darmo.",
          },
          { value: "tax", title: "Podatki", content: "Stawki OSS dla sprzedaży w UE." },
          { value: "customs", title: "Cła", disabled: true, content: "Tylko w planie Business." },
          { value: "returns", title: "Zwroty", content: "30 dni na zwrot bez podania przyczyny." },
        ]}
      />
    </Demo>
  );
}

export function BreadcrumbsExample(): ReactElement {
  return (
    <Demo column>
      <Breadcrumbs
        aria-label="Okruszki, zamówienie"
        items={[
          { label: "Northwind Ltd.", href: "#" },
          { label: "Zamówienia", href: "#" },
          { label: "#10492" },
        ]}
      />
      <Breadcrumbs
        aria-label="Okruszki, eksport"
        collapsedLabel={(count) => `Pokaż ${count} ukryte poziomy`}
        onNavigate={() => {}}
        items={[
          { label: "Northwind Ltd.", href: "#" },
          { label: "Raporty", href: "#" },
          { label: "2026", href: "#" },
          { label: "Eksporty", href: "#" },
          { label: "orders-2026-11.csv" },
        ]}
      />
    </Demo>
  );
}

const paginationLabels = {
  previous: "Poprzednia strona",
  next: "Następna strona",
  page: (page: number) => `Strona ${page}`,
  range: (from: string, to: string, total: string) => `${from}–${to} z ${total}`,
  compact: (page: string, count: string) => `Strona ${page} z ${count}`,
  pageSize: "Wierszy na stronę",
  perPage: (size: string) => `${size} na stronę`,
};

export function PaginationExample(): ReactElement {
  return (
    <Demo column>
      <Pagination
        total={1284}
        defaultPage={7}
        locale="pl-PL"
        labels={{ ...paginationLabels, nav: "Stronicowanie zamówień" }}
      />
      <Pagination
        total={1284}
        defaultPage={7}
        variant="compact"
        locale="pl-PL"
        labels={{ ...paginationLabels, nav: "Stronicowanie, wersja kompaktowa" }}
      />
    </Demo>
  );
}

export function StepperExample(): ReactElement {
  const [step, setStep] = useState(2);
  return (
    <Demo column>
      <Stepper
        aria-label="Konfiguracja konta"
        value={step}
        onValueChange={setStep}
        labels={{
          complete: "ukończony",
          current: "bieżący krok",
          error: "zawiera błąd",
          upcoming: "nierozpoczęty",
        }}
        steps={[
          { label: "Konto", description: "Gotowe" },
          { label: "Płatności", description: "Gotowe" },
          { label: "Magazyny", description: "Krok 3 z 4" },
          { label: "Podsumowanie", description: "Nierozpoczęty" },
        ]}
      />
    </Demo>
  );
}

export function SidebarExample(): ReactElement {
  return (
    <div className="ts-demo-shell not-content">
      <Sidebar.Provider>
        <Sidebar.Root aria-label="Główna">
          <Sidebar.Content>
            <Sidebar.Section>
              <Sidebar.Item href="#" icon={home}>
                Pulpit
              </Sidebar.Item>
              <Sidebar.Submenu label="Zamówienia" icon={box} active defaultOpen>
                <Sidebar.Item href="#" badge="1 284">
                  Wszystkie
                </Sidebar.Item>
                <Sidebar.Item href="#" active badge="12">
                  Zwroty
                </Sidebar.Item>
              </Sidebar.Submenu>
              <Sidebar.Item href="#" icon={users}>
                Klienci
              </Sidebar.Item>
              <Sidebar.Item href="#" icon={receipt} badge="3" badgeVariant="danger">
                Faktury
              </Sidebar.Item>
            </Sidebar.Section>
            <Sidebar.Section label="Ustawienia">
              <Sidebar.Item href="#" icon={settings}>
                Obszar roboczy
              </Sidebar.Item>
            </Sidebar.Section>
          </Sidebar.Content>
        </Sidebar.Root>
        <Sidebar.Inset>
          <Topbar>
            <Sidebar.Trigger
              labels={{ collapse: "Zwiń menu", expand: "Rozwiń menu", open: "Otwórz menu" }}
            />
            <Breadcrumbs
              aria-label="Okruszki, aplikacja"
              items={[{ label: "Zamówienia", href: "#" }, { label: "Zwroty" }]}
            />
            <Topbar.Spacer />
            <Button variant="primary" startIcon={plus}>
              Nowy zwrot
            </Button>
          </Topbar>
        </Sidebar.Inset>
      </Sidebar.Provider>
    </div>
  );
}
