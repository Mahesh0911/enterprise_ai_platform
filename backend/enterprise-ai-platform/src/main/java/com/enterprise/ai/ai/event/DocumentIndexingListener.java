
package com.enterprise.ai.ai.event;

import com.enterprise.ai.ai.service.DocumentIndexingService;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class DocumentIndexingListener {

    private final DocumentIndexingService indexingService;

    public DocumentIndexingListener(
            DocumentIndexingService indexingService) {
        this.indexingService = indexingService;
    }

    @TransactionalEventListener(
            phase = TransactionPhase.AFTER_COMMIT
    )
    public void handleDocumentIndexing(
            DocumentIndexingEvent event) {

        indexingService.indexDocument(event.documentId());
    }
}
