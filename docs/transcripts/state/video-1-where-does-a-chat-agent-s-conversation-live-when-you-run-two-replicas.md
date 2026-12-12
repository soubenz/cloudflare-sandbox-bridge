# Video 1. Where does a chat agent's conversation live when you run two replicas?

429 spoken words, about 2:31 at 170 words a minute (page pauses come on top).

## Scene 1: The question

1. **Hook.** Where does a chat agent's conversation live when you run two replicas? If it lives in the process's memory, customers end up repeating themselves, and one of them gets refunded twice.
2. **Load balancer.** A replica is one copy of the same service. A load balancer in front spreads requests across the copies, here with round-robin, so each turn goes to the next replica in line.

## Scene 2: Forgetting

3. **Two halves.** Say Priya is chatting with a billing agent. Replica one takes her first turn and keeps her account number in a dictionary in its own memory. Her second turn, the amount of 42.50, lands on replica two.
4. **In-process state.** Keeping it there is called in-process state, and it splits her conversation in two. On turn four, replica one replies knowing only her account, as if she never gave the amount.

## Scene 3: Sticky sessions

5. **Pin it.** A common fix is sticky sessions, also called session affinity, where the load balancer sends every turn of a conversation to the replica that started it.
6. **The pinned replica goes.** That stops the forgetting, but each conversation still lives in one process. If that replica crashes or is redeployed, its conversations are lost, and surviving that is the point of a second replica.

## Scene 4: Stateless

7. **The store.** The fix is to make the replicas stateless, meaning they keep nothing between turns. Before it answers, a replica reads the whole thread, every turn so far, from a shared conversation store.
8. **Any replica, any turn.** That costs a round trip to the store per turn, and in return any replica can take any turn. Replica one now answers turn four knowing the account and the amount.

## Scene 5: The second refund

9. **Lost connection.** The double refund has a different cause. On turn three the payments provider moves the money, and then the connection drops before its reply gets back.
10. **Retry.** That error doesn't tell you whether the money moved. The load balancer retries the turn on the other replica, which has no record of the first attempt, so it refunds 42.50 again.

## Scene 6: Checkpoint

11. **Idempotency key.** So before calling the provider, the replica picks an idempotency key, a reference it chooses itself, and saves it in the store as a checkpoint, a note of how far the turn got. Then it sends the key with the refund.
12. **The retry asks.** The retry finds that checkpoint, asks the provider whether the key was carried out, gets a yes, and replies without refunding. The provider's log shows one refund.

## Scene 7: The recipe

13. **Recap.** Keep the conversation and each turn's checkpoint in the store, and keep the replicas stateless. Then any replica can take any turn, and a retry finishes a turn instead of repeating it.
14. **Call to action.** Open the lab, Two replicas, two different conversations, and fix the billing desk until all three checks pass.
