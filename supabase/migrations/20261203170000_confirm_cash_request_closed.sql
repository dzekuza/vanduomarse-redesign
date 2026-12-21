-- Visitors can no longer choose to pay on site (ADR-0173), so nobody may confirm their own unpaid request.
-- Without this a signed-in customer could still call the function with the public key.
-- Apply only AFTER the code without the cash option is deployed: the older code calls this function and would
-- tell the customer the booking is confirmed while it stays pending.
revoke execute on function public.confirm_cash_request(text) from public, anon, authenticated;
