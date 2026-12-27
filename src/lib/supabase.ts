import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://islfdgrtmeqatnmqctao.supabase.co';
const supabaseKey = 'sb_publishable_8t75uTswLjsrZJvIkCcVEw_ZRz517y4';

export const supabase = createClient(supabaseUrl, supabaseKey);