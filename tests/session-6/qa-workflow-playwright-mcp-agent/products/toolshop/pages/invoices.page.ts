import { ToolshopUrls } from '../models/toolshop-urls.const';
import { ToolshopBasePage } from './toolshop-base.page';

/** /account/invoices — "My account → Invoices" (AC6). */
export class InvoicesPage extends ToolshopBasePage {
  elements = {
    invoicesHeading: () => this.page.getByRole('heading', { name: 'Invoices' }),
    invoiceTable: () => this.page.getByRole('table'),
    /** Other students share the demo accounts, so a row is found by its invoice number, never by position. */
    invoiceRow: (invoiceNumber: string) =>
      this.page.getByRole('row').filter({ has: this.page.getByRole('cell', { name: invoiceNumber, exact: true }) }),
  };

  async open(): Promise<void> {
    await this.goto(ToolshopUrls.invoices);
  }
}
